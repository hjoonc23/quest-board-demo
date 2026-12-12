/* ============================================================
   GuildPost demo v0.07 — dashboards and financial reports (PROPOSAL)
   Joon hasn't approved the report list or the dashboard layout yet.
   One page, #/dashboard, that shows a Merchant or an Adventurer the
   reports that fit their side:
     Business: spend summary, funds held and committed, cost per quest
     Creator:  earnings summary, payout status, year-end tax summary
   Every figure comes from one shared, fictional sample history plus any
   quests moved along in the workroom, so both sides always agree.
   ============================================================ */

/* ---------- Assumptions the demo makes (all to be decided) ---------- */
const BONUS_WINDOW_DAYS = 60;   // how long bonus results are tracked after approval
const PAYOUT_DELAY_DAYS = 3;    // approval → base pay released
const KILL_FEE_SHARE = 0.3;     // matches INFO.killfee
const HISTORY_MONTHS = 18;

/* IRS information-return thresholds, by tax year (payments made in that year).
   1099-NEC: $600 through 2025; $2,000 for 2026; $2,100 for 2027 (One Big Beautiful Bill Act).
   1099-K: more than $20,000 AND more than 200 transactions (reinstated retroactively). */
const TAX_THRESHOLDS = {
  2025: { nec: 600, k: "more than $20,000 and more than 200 transactions" },
  2026: { nec: 2000, k: "more than $20,000 and more than 200 transactions" },
  2027: { nec: 2100, k: "more than $20,000 and more than 200 transactions" }
};

Object.assign(INFO, {
  held: "Money you've paid into GuildPost that hasn't gone to a creator yet. Base pay is released when you approve the work; a bonus cap stays held until its tracking window ends, and anything not earned comes back to you.",
  costPerPiece: "Cash paid (base, bonuses and kill fees) divided by the pieces you can use. Work rejected with a kill fee stays with the creator, so it adds cost but no pieces.",
  productCredit: "Products, experiences or store credit at retail value. It isn't cash, but it counts as the creator's taxable income.",
  payoutStages: "Held: the business has paid, and the work is in progress. Approved: the work is approved and your payout is on its way. Bonus tracking: results are still being counted; the final amount is paid when the window ends.",
  taxForms: "Which form you receive, and from whom, depends on how payments are routed. That's still being decided for GuildPost. Income is taxable whether or not a form arrives."
});
Object.assign(INFO_LABEL, {
  held: "About funds held", costPerPiece: "About cost per piece", productCredit: "About product credit",
  payoutStages: "About payout stages", taxForms: "About tax forms"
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

const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const round5 = n => Math.round(n / 5) * 5;
const pick = (weights, r) => {
  const entries = Object.entries(weights), total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r * total;
  for (const [k, w] of entries) { if ((x -= w) <= 0) return k; }
  return entries[entries.length - 1][0];
};

/* Builds every past engagement (one creator on one quest) for every business.
   Deterministic: the same records on every load, dated relative to today. */
function buildHistory(now) {
  let seed = 20261;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const used = {}, rows = [];
  for (let back = HISTORY_MONTHS - 1; back >= 0; back--) {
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
          // newer creators only appear in recent months. Everyone else is a pool adventurer.
          // Uses the starting data, not live progress, so paying a quest never reshuffles the history.
          const eligible = FEATURED_CREATORS.filter(c =>
            (c.tierCounts || {})[tier] && (used[c.id] || 0) < c.questsDone && back < (c.questsDone < HISTORY_MONTHS ? c.questsDone : 99) &&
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

/* ---------- Periods ---------- */
const PERIODS = { month: "This month", quarter: "This quarter", year: "This year", "12m": "Last 12 months" };
function periodRange(p, now) {
  const y = now.getFullYear(), mo = now.getMonth();
  const start = p === "month" ? new Date(y, mo, 1) : p === "quarter" ? new Date(y, mo - (mo % 3), 1) : p === "12m" ? new Date(y, mo - 11, 1) : new Date(y, 0, 1);
  const label = p === "month" ? now.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : p === "quarter" ? `Q${Math.floor(mo / 3) + 1} ${y}` : p === "12m" ? `${start.toLocaleDateString("en-US", { month: "short", year: "numeric" })} to today` : `${y} so far`;
  return { start, end: now, label };
}
const inRange = (d, rg) => d >= rg.start && d <= rg.end;

function sumMoves(rows, rg, now) {
  const t = { base: 0, bonus: 0, killFee: 0, loot: 0, refund: 0 };
  rows.forEach(r => moves(r, now).forEach(m => { if (inRange(m.date, rg)) t[m.kind] += m.amount; }));
  t.cash = t.base + t.bonus + t.killFee;
  return t;
}

/* ---------- Small view helpers ---------- */
const creatorLink = r => r.creatorId ? `<a href="#/creator/${r.creatorId}">${esc(creator(r.creatorId).name)}</a>` : `<span class="muted">Another creator</span>`;
const bizLink = id => `<a href="#/business/${id}">${esc(findBiz(id).name)}</a>`;
const questName = r => `${esc(r.quest.title)} ${tierBadge(r.quest.tier)}${r.fromWorkroom ? ` <span class="pill">From your workroom</span>` : ""}`;
const tile = (label, value, note = "") => `<div class="stat dash-stat"><small>${label}</small><b>${value}</b>${note ? `<span class="muted small">${note}</span>` : ""}</div>`;
const shortDate = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function periodPicker(period) {
  return `<label class="dash-period"><span>Period</span><select data-dash-param="period">${Object.entries(PERIODS).map(([k, v]) => `<option value="${k}" ${k === period ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
}

/* Monthly columns for the last 12 months: one series, so one color and no legend.
   Each column is focusable and shows its value on hover or focus; a table view follows. */
function monthlyChart(rows, now, kinds, title) {
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1), end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const t = sumMoves(rows, { start, end: end > now ? now : end }, now);
    months.push({ start, value: kinds.reduce((s, k) => s + t[k], 0), current: i === 0 });
  }
  const max = Math.max(...months.map(m => m.value), 1);
  const nice = Math.ceil(max / 500) * 500;
  const lbl = m => m.start.toLocaleDateString("en-US", { month: "long", year: "numeric" }) + (m.current ? " (so far)" : "");
  return `
  <figure class="dash-chart">
    <figcaption>${title}</figcaption>
    <div class="dash-plot" role="list" aria-label="${esc(title)}, by month">
      <span class="dash-gridlabel" aria-hidden="true">${money(nice)}</span>
      ${months.map(m => `
        <div class="dash-col" role="listitem" tabindex="0" aria-label="${lbl(m)}: ${money(m.value)}">
          <span class="dash-bar" style="height:${(m.value / nice) * 100}%"></span>
          <span class="dash-tip" aria-hidden="true">${lbl(m)}<b>${money(m.value)}</b></span>
          <span class="dash-month" aria-hidden="true">${m.start.toLocaleDateString("en-US", { month: "short" })}</span>
        </div>`).join("")}
    </div>
    <details class="dash-details"><summary>Show as a table</summary>
      <div class="table-wrap" tabindex="0" role="region" aria-label="${esc(title)} table"><table class="xp-table">
        <thead><tr><th>Month</th><th>Amount</th></tr></thead>
        <tbody>${months.map(m => `<tr><td>${lbl(m)}</td><td>${money(m.value)}</td></tr>`).join("")}</tbody>
      </table></div>
    </details>
  </figure>`;
}

const dashNote = `<p class="notice-soft dash-note small"><b>Proposed reports, sample figures.</b> These reports are a proposal, and every amount here is fictional demo data. Plan and service fees haven't been set, so they aren't included. Quests you move along in the workroom are added, dated today.</p>`;
const sectionNav = items => `<nav class="dash-nav" aria-label="Dashboard sections">${items.map(([id, label]) => `<a href="#/dashboard" data-scroll="#${id}">${label}</a>`).join("")}</nav>`;

/* ---------- Business dashboard ---------- */
function bizDashboard(b, params) {
  const now = new Date(), period = PERIODS[params.get("period")] ? params.get("period") : "year", rg = periodRange(period, now);
  const rows = ledger().filter(r => r.quest.businessId === b.id);
  const t = sumMoves(rows, rg, now);

  // Funds held today
  const heldRows = rows.map(r => {
    const st = stageOf(r, now), cap = r.quest.bonus ? r.quest.bonus.cap : 0;
    if (st === "progress") return { r, st, held: r.quest.base + cap, next: r.fromWorkroom ? "Released when you approve the draft, or automatically 5 days after it's submitted" : `Due about ${shortDate(r.approved)}`, back: 0 };
    if (st === "approved") return { r, st, held: r.quest.base + cap, next: `Base pay releases ${shortDate(r.paid)}`, back: 0 };
    if (st === "tracking") { const so = bonusSoFar(r, now); return { r, st, held: cap, next: `Bonus window ends ${shortDate(r.bonusEnds)}; ${money(so)} earned so far`, back: cap - so }; }
    return null;
  }).filter(Boolean).sort((a, z) => a.r.approved - z.r.approved);
  const heldWork = heldRows.filter(h => h.st !== "tracking").reduce((s, h) => s + h.held, 0);
  const heldBonus = heldRows.filter(h => h.st === "tracking").reduce((s, h) => s + h.held, 0);
  const expectedBack = heldRows.reduce((s, h) => s + h.back, 0);
  const stageLabel = { progress: "Work in progress", approved: "Approved", tracking: "Bonus tracking" };

  // Cost per quest: finished engagements, grouped by quest, in the selected period
  const groups = {};
  rows.forEach(r => {
    const st = stageOf(r, now);
    if (st === "progress" || !inRange(r.approved, rg)) return;
    const g = groups[r.quest.key] = groups[r.quest.key] || { q: r.quest, rows: [], date: r.approved };
    g.rows.push(r); if (r.approved > g.date) g.date = r.approved;
  });
  const costRows = Object.values(groups).sort((a, z) => z.date - a.date).map(g => {
    let cash = 0, credit = 0, pieces = 0, kills = 0, revs = 0, tracking = false;
    g.rows.forEach(r => {
      moves(r, now).forEach(m => { if (m.kind === "loot") credit += m.amount; else if (m.kind !== "refund") cash += m.amount; });
      if (r.killed) kills++; else pieces += r.quest.pieces;
      if (!r.killed && stageOf(r, now) === "approved") cash += r.quest.base; // approved: cost is set even if payout is pending
      if (stageOf(r, now) === "tracking") tracking = true;
      revs += r.revisionsUsed;
    });
    return { g, cash, credit, pieces, kills, revs: revs / g.rows.length, tracking };
  });
  const totals = costRows.reduce((s, c) => ({ cash: s.cash + c.cash, pieces: s.pieces + c.pieces }), { cash: 0, pieces: 0 });

  return `
  <div class="wrap page dash">
    <div class="page-head">
      <p class="eyebrow">${esc(b.name)}</p>
      <h1>Dashboard</h1>
      <p class="greet">What your creator content costs, and where your money is right now.</p>
    </div>
    ${dashNote}
    ${sectionNav([["dash-spend", "Spend"], ["dash-held", "Funds held"], ["dash-cost", "Cost per quest"]])}

    <section class="dash-section" id="dash-spend" tabindex="-1" aria-labelledby="h-spend">
      <div class="dash-head"><h2 id="h-spend">Spend summary</h2>${periodPicker(period)}</div>
      <p class="muted small">${rg.label}. Counted when money reaches the creator.</p>
      <div class="stats dash-stats">
        ${tile("Paid to creators", money(t.cash))}
        ${tile("Base pay", money(t.base))}
        ${tile("Performance bonuses", money(t.bonus))}
        ${tile("Kill fees", money(t.killFee))}
      </div>
      <ul class="dash-extra small">
        <li>Product or store credit given: <b>${money(t.loot)}</b> retail value ${info("productCredit")}</li>
        <li>Returned to you: <b>${money(t.refund)}</b> (unearned bonuses and the rest of base pay on rejected work)</li>
        <li>Plan fee (${esc(b.plan)}): <span class="ph">price to be set</span></li>
      </ul>
      ${monthlyChart(rows, now, ["base", "bonus", "killFee"], "Paid to creators, last 12 months")}
    </section>

    <section class="dash-section" id="dash-held" tabindex="-1" aria-labelledby="h-held">
      <div class="dash-head"><h2 id="h-held">Funds held and committed ${info("held")}</h2></div>
      <p class="muted small">As of today, ${shortDate(now)}.</p>
      <div class="stats dash-stats">
        ${tile("Held now", money(heldWork + heldBonus))}
        ${tile("For work in progress", money(heldWork), "Base pay, plus bonus caps")}
        ${tile("Bonus caps being tracked", money(heldBonus))}
        ${tile("Expected back to you", money(expectedBack), "Estimate, if no more results come in")}
      </div>
      ${heldRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Funds held, by quest (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th>Quest</th><th>Creator</th><th>Stage</th><th class="num">Held</th><th>What happens next</th></tr></thead>
        <tbody>${heldRows.map(h => `<tr><td>${questName(h.r)}</td><td>${creatorLink(h.r)}</td><td>${stageLabel[h.st]}</td><td class="num">${money(h.held)}</td><td>${h.next}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">Nothing is held right now.</p>`}
    </section>

    <section class="dash-section" id="dash-cost" tabindex="-1" aria-labelledby="h-cost">
      <div class="dash-head"><h2 id="h-cost">Cost per quest ${info("costPerPiece")}</h2>${periodPicker(period)}</div>
      <p class="muted small">${rg.label}. Quests with at least one creator's work finished.${totals.pieces ? ` Overall: <b>${money(Math.round(totals.cash / totals.pieces))}</b> per usable piece.` : ""}</p>
      ${costRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Cost per quest (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th>Quest</th><th>Finished</th><th class="num">Creators</th><th class="num">Usable pieces</th><th class="num">Cash cost</th><th class="num">Product credit</th><th class="num">Per piece</th><th class="num">Revisions used</th><th>Result</th></tr></thead>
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
  </div>`;
}

/* ---------- Creator dashboard ---------- */
function creatorDashboard(c, params) {
  const now = new Date(), period = PERIODS[params.get("period")] ? params.get("period") : "year", rg = periodRange(period, now);
  const rows = ledger().filter(r => r.creatorId === c.id);
  const t = sumMoves(rows, rg, now);

  // Payout status
  const stages = rows.map(r => ({ r, st: stageOf(r, now) }));
  const held = stages.filter(s => s.st === "progress").reduce((s, x) => s + x.r.quest.base, 0);
  const approved = stages.filter(s => s.st === "approved");
  const tracking = stages.filter(s => s.st === "tracking" || (s.st === "approved" && s.r.quest.bonus));
  const soFar = tracking.reduce((s, x) => s + bonusSoFar(x.r, now), 0), capLeft = tracking.reduce((s, x) => s + x.r.quest.bonus.cap, 0);
  const last30 = { start: addDays(now, -30), end: now };
  const paid30 = sumMoves(rows, last30, now).cash;
  const upcoming = [
    ...stages.filter(s => s.st === "progress").map(s => ({ r: s.r, what: "Base pay, held", amount: s.r.quest.base, when: s.r.fromWorkroom ? "When the business approves (automatic after 5 days without a reply)" : `About ${shortDate(s.r.paid)}` , sort: s.r.paid })),
    ...approved.map(s => ({ r: s.r, what: "Base pay, approved", amount: s.r.quest.base, when: shortDate(s.r.paid), sort: s.r.paid })),
    ...tracking.map(s => ({ r: s.r, what: `Bonus, ${money(bonusSoFar(s.r, now))} earned so far`, amount: s.r.quest.bonus.cap, cap: true, when: shortDate(s.r.bonusEnds), sort: s.r.bonusEnds }))
  ].sort((a, z) => a.sort - z.sort);
  const recent = [];
  rows.forEach(r => moves(r, now).forEach(m => { if (m.kind !== "refund") recent.push({ r, m }); }));
  recent.sort((a, z) => z.m.date - a.m.date);
  const kindLabel = { base: "Base pay", bonus: "Performance bonus", killFee: "Kill fee", loot: "Product or store credit" };

  // Year-end tax summary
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
  const th = TAX_THRESHOLDS[year];
  const historyStart = new Date(now.getFullYear(), now.getMonth() - HISTORY_MONTHS + 1, 1);
  const partialYear = year === historyStart.getFullYear() && historyStart.getMonth() > 0;

  return `
  <div class="wrap page dash">
    <div class="page-head">
      <p class="eyebrow">${esc(c.name)} · ${standing(c).rank.name}</p>
      <h1>Dashboard</h1>
      <p class="greet">What you've earned, what's on its way, and what to hand your tax preparer.</p>
    </div>
    ${dashNote}
    ${sectionNav([["dash-earn", "Earnings"], ["dash-payouts", "Payouts"], ["dash-tax", "Tax summary"]])}

    <section class="dash-section" id="dash-earn" tabindex="-1" aria-labelledby="h-earn">
      <div class="dash-head"><h2 id="h-earn">Earnings summary</h2>${periodPicker(period)}</div>
      <p class="muted small">${rg.label}. Counted when the money is paid out to you.</p>
      <div class="stats dash-stats">
        ${tile("Cash earned", money(t.cash))}
        ${tile("Base pay", money(t.base))}
        ${tile("Performance bonuses", money(t.bonus))}
        ${tile("Kill fees", money(t.killFee))}
      </div>
      <ul class="dash-extra small">
        <li>Product or store credit received: <b>${money(t.loot)}</b> retail value ${info("productCredit")}</li>
        <li>Cash plus product credit: <b>${money(t.cash + t.loot)}</b></li>
        <li>GuildPost service fee: <span class="ph">to be set</span> (not deducted here)</li>
      </ul>
      ${monthlyChart(rows, now, ["base", "bonus", "killFee"], "Cash earned, last 12 months")}
    </section>

    <section class="dash-section" id="dash-payouts" tabindex="-1" aria-labelledby="h-pay">
      <div class="dash-head"><h2 id="h-pay">Payout status ${info("payoutStages")}</h2></div>
      <p class="muted small">As of today, ${shortDate(now)}.</p>
      <div class="stats dash-stats">
        ${tile("Held for work in progress", money(held))}
        ${tile("Approved, payout coming", money(approved.reduce((s, x) => s + x.r.quest.base, 0)))}
        ${tile("Bonuses being tracked", money(soFar), capLeft ? `Earned so far, of up to ${money(capLeft)}` : "")}
        ${tile("Paid in the last 30 days", money(paid30))}
      </div>
      <h3>Coming up</h3>
      ${upcoming.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Upcoming payouts (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th>Quest</th><th>Business</th><th>Payment</th><th class="num">Amount</th><th>Expected</th></tr></thead>
        <tbody>${upcoming.map(u => `<tr><td>${questName(u.r)}</td><td>${bizLink(u.r.quest.businessId)}</td><td>${u.what}</td><td class="num">${u.cap ? "Up to " : ""}${money(u.amount)}</td><td>${u.when}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">Nothing pending right now.</p>`}
      <h3>Recent payments</h3>
      ${recent.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Recent payments (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th>Date</th><th>Quest</th><th>Business</th><th>Type</th><th class="num">Amount</th></tr></thead>
        <tbody>${recent.slice(0, 8).map(x => `<tr><td>${shortDate(x.m.date)}</td><td>${questName(x.r)}</td><td>${bizLink(x.r.quest.businessId)}</td><td>${kindLabel[x.m.kind]}</td><td class="num">${money(x.m.amount)}${x.m.kind === "loot" ? " value" : ""}</td></tr>`).join("")}</tbody>
      </table></div>` : `<p class="muted">No payments yet.</p>`}
    </section>

    <section class="dash-section" id="dash-tax" tabindex="-1" aria-labelledby="h-tax">
      <div class="dash-head"><h2 id="h-tax">Year-end tax summary ${info("taxForms")}</h2>
        ${years.length > 1 ? `<label class="dash-period"><span>Tax year</span><select data-dash-param="year">${years.map(y => `<option ${y === year ? "selected" : ""}>${y}</option>`).join("")}</select></label>` : ""}</div>
      <p class="muted small">${year}${year === now.getFullYear() ? " so far" : ""}, by the date each payment reached you.${partialYear ? ` The sample history starts in ${historyStart.toLocaleDateString("en-US", { month: "long", year: "numeric" })}, so this year is incomplete.` : ""}</p>
      ${taxRows.length ? `
      <div class="table-wrap" tabindex="0" role="region" aria-label="Tax summary by business (scrolls sideways)"><table class="xp-table dash-table">
        <thead><tr><th>Business</th><th class="num">Cash payments</th><th class="num">Cash total</th><th class="num">Product credit</th><th class="num">Total income</th></tr></thead>
        <tbody>${taxRows.map(([id, x]) => `<tr><td>${bizLink(id)}</td><td class="num">${x.payments}</td><td class="num">${money(x.cash)}</td><td class="num">${x.credit ? money(x.credit) : "—"}</td><td class="num">${money(x.cash + x.credit)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><th>Total</th><th class="num">${tot.payments}</th><th class="num">${money(tot.cash)}</th><th class="num">${money(tot.credit)}</th><th class="num">${money(tot.cash + tot.credit)}</th></tr></tfoot>
      </table></div>
      <button type="button" class="btn" data-tax-csv="${year}">Download for your tax preparer (CSV)</button>` : `<p class="muted">No income recorded for ${year}.</p>`}
      <div class="card dash-taxnote small">
        <h3>About tax forms</h3>
        ${th ? `<p>For payments made in ${year}, the IRS reporting threshold is <b>${money(th.nec)}</b> for Form 1099-NEC, and ${th.k} for Form 1099-K, which payment processors send.</p>` : `<p>Check the IRS website for ${year}'s reporting thresholds.</p>`}
        <p>Which form you get, and from whom, depends on how GuildPost routes payments, and that hasn't been decided. Either way, all of this is taxable income, including product credit and amounts below the thresholds, whether or not a form arrives.</p>
        <p class="muted">This summary isn't tax advice. Your tax preparer can tell you what to report and whether to make quarterly estimated payments.</p>
      </div>
    </section>
  </div>`;
}

function taxCsv(c, year) {
  const now = new Date(), yr = { start: new Date(year, 0, 1), end: new Date(year, 11, 31, 23, 59, 59) };
  const kindLabel = { base: "Base pay", bonus: "Performance bonus", killFee: "Kill fee", loot: "Product or store credit (retail value)" };
  const lines = [["Date", "Business", "Quest", "Type", "Amount (USD)"]];
  const rows = ledger().filter(r => r.creatorId === c.id);
  const items = [];
  rows.forEach(r => moves(r, now).forEach(m => { if (m.kind !== "refund" && inRange(m.date, yr)) items.push({ r, m }); }));
  items.sort((a, z) => a.m.date - z.m.date).forEach(({ r, m }) =>
    lines.push([m.date.toISOString().slice(0, 10), findBiz(r.quest.businessId).name, r.quest.title, kindLabel[m.kind], m.amount.toFixed(2)]));
  lines.push([], ["GuildPost demo: sample data, not a real tax record."]);
  return lines.map(l => l.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
}

function pageDashboard(params) {
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Dashboard</h1><p>Sign in to see your spend or earnings, payouts and reports.</p><a class="btn primary" href="#/signin?next=%23%2Fdashboard">Sign in</a></div></div>`;
  if (isBiz()) { const b = findBiz(viewAs.id); return b ? bizDashboard(b, params) : notFound(); }
  const c = creator(viewAs.id);
  return c ? creatorDashboard(c, params) : notFound();
}

/* Period and year pickers rewrite the address, so a view can be bookmarked. */
document.addEventListener("change", e => {
  const sel = e.target.closest("[data-dash-param]");
  if (!sel) return;
  const [, query] = location.hash.split("?");
  const p = new URLSearchParams(query || "");
  p.set(sel.dataset.dashParam, sel.value);
  const id = sel.closest(".dash-section")?.id;
  history.replaceState(null, "", "#/dashboard?" + p.toString());
  render(true);
  if (id) document.getElementById(id)?.querySelector("[data-dash-param]")?.focus();
});

document.addEventListener("click", e => {
  const b = e.target.closest("[data-tax-csv]");
  if (!b || viewAs.type !== "creator") return;
  const c = creator(viewAs.id), year = +b.dataset.taxCsv;
  const url = URL.createObjectURL(new Blob([taxCsv(c, year)], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `guildpost-demo-income-${year}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Downloaded your income summary");
});

{
  const prevRoutes = window.ROUTES;
  window.ROUTES = (parts, params) => Object.assign(prevRoutes(parts, params), { dashboard: () => pageDashboard(params) });
}
