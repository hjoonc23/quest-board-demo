/* ============================================================
   GuildPost demo — account settings, two-step verification
   (authenticator app), simulated "Continue with Google", and the
   sign-in step that asks for a code.
   The authenticator app part is real: it follows RFC 6238 (TOTP), so
   Google Authenticator, Microsoft Authenticator, 1Password, Authy and
   others generate working codes. Text messages and Google are simulated.
   ============================================================ */

const settingsAll = store.init("settings", {});
const saveSettings = () => store.set("settings", settingsAll);
const meKey = () => `${viewAs.type}:${viewAs.id}`;
function mine(key = meKey()) {
  if (!settingsAll[key]) settingsAll[key] = { notify: {}, billing: {}, payout: {}, mailing: {} };
  return settingsAll[key];
}
const ownAccount = (key = meKey()) => accounts.find(a => `${a.type}:${a.id}` === key);
const loginEmail = (key = meKey()) => ownAccount(key)?.email || Object.keys(DEMO_LOGINS).find(e => DEMO_LOGINS[e] === key) || "";

/* Profile edits made to sample businesses are kept as overrides. */
Object.entries(settingsAll).forEach(([k, s]) => {
  if (k.startsWith("business:") && s.profile) { const b = findBiz(k.split(":")[1]); if (b) Object.assign(b, s.profile); }
});

/* ---------- TOTP (RFC 6238) ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32(bytes) {
  let bits = 0, val = 0, out = "";
  for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function unbase32(s) {
  const clean = s.replace(/[\s=-]/g, "").toUpperCase(); let bits = 0, val = 0; const out = [];
  for (const ch of clean) { const i = B32.indexOf(ch); if (i < 0) continue; val = (val << 5) | i; bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return new Uint8Array(out);
}
async function totpAt(secretB32, step) {
  const key = await crypto.subtle.importKey("raw", unbase32(secretB32), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new ArrayBuffer(8), v = new DataView(msg);
  v.setUint32(0, Math.floor(step / 2 ** 32)); v.setUint32(4, step >>> 0);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const o = sig[19] & 15;
  const bin = ((sig[o] & 0x7f) << 24) | (sig[o + 1] << 16) | (sig[o + 2] << 8) | sig[o + 3];
  return String(bin % 1e6).padStart(6, "0");
}
/* Accepts the current 30-second code or one step either side (clock drift); never the same step twice. */
async function checkTotp(mfa, code) {
  const now = Math.floor(Date.now() / 30000);
  for (const w of [0, -1, 1]) {
    const step = now + w;
    if (mfa.lastStep && step <= mfa.lastStep) continue;
    if (await totpAt(mfa.secret, step) === code) return step;
  }
  return 0;
}
async function sha256(text) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join(""); }
function makeRecoveryCodes() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes (0/o, 1/l/i)
  return Array.from({ length: 10 }, () => { const r = crypto.getRandomValues(new Uint8Array(8)); const s = [...r].map(x => abc[x % abc.length]).join(""); return s.slice(0, 4) + "-" + s.slice(4); });
}
async function useRecoveryCode(mfa, input) {
  const h = await sha256(input.toLowerCase().replace(/[\s-]/g, ""));
  const i = mfa.recovery.indexOf(h);
  if (i < 0) return false;
  mfa.recovery.splice(i, 1); // each recovery code works once
  return true;
}
function qrSVG(text) {
  try { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 5, margin: 3, scalable: true, alt: "QR code for your authenticator app" }); }
  catch (e) { return `<p class="small">QR code unavailable. Use the setup key instead.</p>`; }
}
window.needsMfa = who => !!(settingsAll[who] && settingsAll[who].mfa && settingsAll[who].mfa.enabled);

/* ---------- sign-in: second step ---------- */
let mfaPending = null; // { who, keep, next, tries }
window.startMfa = (who, keep, next) => { mfaPending = { who, keep, next, tries: 0 }; location.hash = "#/signin/code"; };
function pageMfa() {
  if (!mfaPending) return `<div class="wrap page narrow"><div class="card"><p>Your sign-in timed out. <a href="#/signin">Sign in again</a></p></div></div>`;
  return `
  <div class="wrap page auth narrow">
    <h1>Two-step verification</h1>
    <p>Open your authenticator app and enter the 6-digit code for <b>GuildPost</b>.</p>
    <form class="card form" id="mfaForm" novalidate>
      <div class="field" data-field="code"><label>Code from your app
        <input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><p class="err" hidden></p></div>
      <label class="inline-check"><input type="checkbox" name="useRecovery"> <span>I can't use my app: enter a recovery code instead</span></label>
      <div class="field" data-field="recovery" hidden><label>Recovery code <input name="recovery" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="12" placeholder="xxxx-xxxx"></label><p class="err" hidden></p></div>
      <button class="btn primary lg block" type="submit">Verify and sign in</button>
    </form>
    <p class="small muted">Lost your phone and your recovery codes? In the real app you can recover your account by confirming your verified phone number and ID. <a href="#/signin">Cancel</a></p>
  </div>`;
}
function bindMfa() {
  const form = $("#mfaForm"); if (!form) return;
  form.code.focus();
  form.useRecovery.addEventListener("change", () => {
    const on = form.useRecovery.checked;
    form.querySelector('[data-field="code"]').hidden = on; form.querySelector('[data-field="recovery"]').hidden = !on;
    (on ? form.recovery : form.code).focus();
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const s = settingsAll[mfaPending.who], mfa = s.mfa;
    if (mfaPending.tries >= 5) return setErrors(form, { code: "Too many tries. Start sign-in again.", recovery: "Too many tries. Start sign-in again." });
    mfaPending.tries++;
    let ok = false;
    if (form.useRecovery.checked) {
      ok = await useRecoveryCode(mfa, form.recovery.value);
      if (!ok) return setErrors(form, { recovery: "That recovery code isn't valid or was already used." });
      toast(`Recovery code used. ${mfa.recovery.length} left.`);
    } else {
      const step = /^\d{6}$/.test(form.code.value) ? await checkTotp(mfa, form.code.value) : 0;
      if (!step) return setErrors(form, { code: "That code doesn't match. Codes change every 30 seconds; check your phone's clock is set automatically." });
      mfa.lastStep = step; ok = true;
    }
    saveSettings();
    const { who, keep, next } = mfaPending; mfaPending = null;
    finishSignIn(who, keep, next);
  });
}
window.finishSignIn = (who, keep, next) => {
  switchView(who, true, keep);
  const [type, id] = who.split(":");
  toast(`Signed in as ${type === "business" ? findBiz(id).name : creator(id).name}`);
  location.hash = next || (type === "business" ? `#/business/${id}` : "#/board");
};

/* ---------- simulated "Continue with Google" ---------- */
window.openSocial = provider => {
  const dlg = document.createElement("div");
  dlg.className = "modal-back";
  dlg.innerHTML = `
    <div class="modal card" role="dialog" aria-modal="true" aria-labelledby="socTitle">
      <h2 id="socTitle">Continue with ${provider} <span class="pill">Simulated</span></h2>
      <p class="small">In the real app, ${provider} opens its own sign-in window and then tells GuildPost your name and a verified email. GuildPost never sees your ${provider} password. Here, type what ${provider} would send.</p>
      <form class="form" id="socForm" novalidate>
        ${field("Name", `<input name="name" autocomplete="name" maxlength="60" required>`, "", "name")}
        ${field("Email", `<input name="email" type="email" autocomplete="email" maxlength="254" required>`, "", "email")}
        <div class="form-actions"><button class="btn primary" type="submit">Continue</button><button class="btn" type="button" data-close-modal>Cancel</button></div>
      </form>
    </div>`;
  document.body.appendChild(dlg);
  const form = dlg.querySelector("form"), close = () => dlg.remove();
  form.name.focus();
  dlg.addEventListener("click", e => { if (e.target === dlg || e.target.closest("[data-close-modal]")) close(); });
  dlg.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  form.addEventListener("submit", e => {
    e.preventDefault();
    const email = emailNorm(form.email.value), name = form.name.value.trim();
    const errs = {}; if (name.length < 2) errs.name = "Enter a name."; if (!emailOk(email)) errs.email = "Enter an email address.";
    if (!setErrors(form, errs)) return;
    const acct = accounts.find(a => a.email === email);
    const key = acct ? `${acct.type}:${acct.id}` : DEMO_LOGINS[email];
    if (key) {
      const s = mine(key);
      if (!s.google) { setErrors(form, { email: `An account already uses this email. Sign in with your password, then link ${provider} under Settings → Security.` }); return; }
      close();
      if (needsMfa(key)) return startMfa(key, true, "");
      return finishSignIn(key, true, "");
    }
    window.socialPrefill = { provider, name, email };
    close();
    toast(`New here: choose an account type to finish signing up`);
    location.hash = "#/join";
  });
};

/* ---------- settings pages ---------- */
const SECTIONS = () => [
  ["account", "Account"], ["security", "Sign-in & security"], isBiz() ? ["billing", "Billing & plan"] : ["payouts", "Payouts & tax"],
  ["notifications", "Notifications"], ["display", "Display"], ["privacy", "Privacy & data"] // order: Joon, 2026-12-12
];
const sampleNote = () => ownAccount() ? "" : `<p class="notice-soft small">This is a sample account. Changes are kept in this browser only${consent === "all" ? "" : " until you close the tab"}.</p>`;
function addressFields(prefix, a = {}, label = "Address") {
  return `<fieldset class="field"><legend>${label}</legend>
    ${field("Street address", `<input name="${prefix}1" autocomplete="address-line1" maxlength="100" value="${esc(a.line1 || "")}">`, "", prefix + "1")}
    ${field("Apartment, suite, etc. (optional)", `<input name="${prefix}2" autocomplete="address-line2" maxlength="100" value="${esc(a.line2 || "")}">`, "", prefix + "2")}
    <div class="row3">
      ${field("City", `<input name="${prefix}City" autocomplete="address-level2" maxlength="60" value="${esc(a.city || "")}">`, "", prefix + "City")}
      ${field("State", stateSelect(prefix + "State", a.state || "CA"), "", prefix + "State")}
      ${field("ZIP code", `<input name="${prefix}Zip" autocomplete="postal-code" inputmode="numeric" maxlength="10" value="${esc(a.zip || "")}">`, "", prefix + "Zip")}
    </div>
    <p class="hint">United States only for now.</p></fieldset>`;
}
const readAddress = (f, p) => ({ line1: f[p + "1"].value.trim(), line2: f[p + "2"].value.trim(), city: f[p + "City"].value.trim(), state: f[p + "State"].value, zip: f[p + "Zip"].value.trim(), country: "US" });
function addressErrors(a, p) {
  const e = {};
  if (!a.line1) e[p + "1"] = "Enter a street address.";
  if (!a.city) e[p + "City"] = "Enter a city.";
  if (!/^\d{5}(-\d{4})?$/.test(a.zip)) e[p + "Zip"] = "Enter a 5-digit ZIP code.";
  return e;
}
const fmtPhone = p => p ? `(${p.slice(2, 5)}) ${p.slice(5, 8)}-${p.slice(8)}` : "";
const maskPhone = p => p ? `(•••) •••-${p.slice(-4)}` : "";

function pageSettings(parts) {
  // Display settings work signed out too: they only change this device.
  if (isGuest() && parts[1] === "display") return `
  <div class="wrap page narrow">
    <div class="page-head"><h1>Display</h1><p class="greet">Theme and button positions for this device. <a href="#/signin?next=%23%2Fsettings">Sign in</a> for account settings.</p></div>
    ${secDisplay()}
  </div>`;
  if (isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>Settings</h1><p>Sign in to manage your account.</p><a class="btn primary" href="#/signin?next=%23%2Fsettings">Sign in</a><p class="small" style="margin-top:1rem">Theme and button positions don't need an account: <a href="#/settings/display">Display settings</a></p></div></div>`;
  const sec = SECTIONS().some(([k]) => k === parts[1]) ? parts[1] : "account";
  const body = { account: secAccount, security: secSecurity, notifications: secNotifications, billing: secBilling, payouts: secPayouts, privacy: secPrivacy, display: secDisplay }[sec]();
  return `
  <div class="wrap page">
    <div class="page-head"><h1>Settings</h1><p class="greet">${esc(isBiz() ? findBiz(viewAs.id).name : creator(viewAs.id).name)} · ${esc(loginEmail())}</p></div>
    <div class="settings-layout">
      <nav class="settings-nav" aria-label="Settings sections">${SECTIONS().map(([k, l]) => `<a href="#/settings/${k}" ${k === sec ? 'aria-current="page" class="on"' : ""}>${l}</a>`).join("")}</nav>
      <div class="settings-body">${sampleNote()}${body}</div>
    </div>
  </div>`;
}

function secAccount() {
  const own = ownAccount(), s = mine(), b = isBiz() && findBiz(viewAs.id), c = !isBiz() && creator(viewAs.id);
  return `
  <form class="card form" id="profileForm" novalidate>
    <h2>Profile</h2>
    ${b ? `
      ${field("Business name (shown to creators)", `<input name="pname" maxlength="80" data-max="80" value="${esc(b.name)}" required>`, "", "pname")}
      ${field("About", `<textarea name="about" rows="3" data-max="300">${esc(b.about || "")}</textarea>`, "", "about")}
      <div class="row3">
        ${field("Website", `<input name="website" type="url" maxlength="200" value="${esc(b.website || "")}" placeholder="https://">`, "", "website")}
        ${field("City shown on profile", `<input name="city" maxlength="60" value="${esc(b.city || "")}">`, "", "city")}
      </div>` : `
      ${field("Name", `<input name="pname" maxlength="60" data-max="60" value="${esc(c.name)}" required>`, "", "pname")}
      ${field("City shown on profile", `<input name="city" maxlength="60" value="${esc(c.city || "")}">`, "", "city")}
      ${field("Short bio", `<textarea name="bio" rows="3" data-max="300">${esc(c.bio || "")}</textarea>`, "", "bio")}
      <p class="hint">Your handle (${esc(c.handle)}) is permanent in the demo; changing it would break links to your profile.</p>`}
    <button class="btn primary" type="submit">Save profile</button>
  </form>
  <div class="card">
    <h2>Sign-in email</h2>
    <p>${esc(loginEmail())} ${own ? `<span class="pill ok">Verified</span>` : `<span class="pill">Sample</span>`}</p>
    ${own ? `<form class="form" id="emailForm" novalidate>
      ${field("New sign-in email", `<input name="email" type="email" autocomplete="email" maxlength="254" required>`, "We'll send a code to the new address. Your old address gets a notice too, in case it wasn't you.", "email")}
      ${pwField("current", "current-password", "Current password")}
      <button class="btn" type="submit">Send code</button>
    </form><div id="emailVerify"></div>` : `<p class="hint">Sample accounts keep their demo email.</p>`}
  </div>`;
}

function secSecurity() {
  const own = ownAccount(), s = mine(), mfa = s.mfa;
  const hasPw = own ? !!own.hash : true;
  return `
  <div class="card">
    <h2>Password</h2>
    ${!own ? `<p>Sample accounts share the demo password and can't change it.</p>` : `
    <form class="form" id="pwForm" novalidate>
      <div class="error-summary" role="alert" tabindex="-1" hidden></div>
      <input type="email" name="username" value="${esc(own.email)}" autocomplete="username" hidden>
      ${hasPw ? pwField("current", "current-password", "Current password") : `<p class="hint">You sign in with Google. Add a password as a backup way in.</p>`}
      ${pwField("newpw", "new-password", hasPw ? "New password" : "Password")}
      <button class="btn primary" type="submit">${hasPw ? "Change password" : "Add password"}</button>
    </form>`}
  </div>
  <div class="card">
    <h2>Two-step verification ${mfa && mfa.enabled ? `<span class="pill ok">On</span>` : `<span class="pill">Off</span>`}</h2>
    <p>After your password, we ask for a 6-digit code from an authenticator app on your phone. Someone who steals your password still can't get in.</p>
    ${mfa && mfa.enabled ? `
      <dl class="facts compact"><dt>Method</dt><dd>Authenticator app (added ${fmtDate(mfa.added)})</dd><dt>Recovery codes left</dt><dd>${mfa.recovery.length} of 10 ${mfa.recovery.length <= 3 ? `<span class="pill no">Running low</span>` : ""}</dd></dl>
      <form class="form" id="mfaManage" novalidate>
        <div class="field" data-field="code"><label>Current code from your app (needed to make changes) <input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><p class="err" hidden></p></div>
        <div class="form-actions"><button class="btn" type="submit" data-mfa="regen">New recovery codes</button><button class="btn danger" type="submit" data-mfa="off">Turn off</button></div>
      </form>` : `
      <button type="button" class="btn primary" data-mfa-setup>Set up an authenticator app</button>
      <div id="mfaSetup"></div>`}
  </div>
  <div class="card">
    <h2>Phone number</h2>
    <p>Used to recover your account if you lose access, and later as a backup sign-in step. Never shown publicly.</p>
    ${s.phone && s.phoneVerified ? `<p><b>${fmtPhone(s.phone)}</b> <span class="pill ok">Verified</span> <button type="button" class="linkbtn" data-phone-remove>Remove</button></p>` : ""}
    <form class="form" id="phoneForm" novalidate>
      ${field(s.phoneVerified ? "Change number" : "Mobile number", `<div class="prefix"><span>+1</span><input name="phone" type="tel" autocomplete="tel-national" inputmode="tel" maxlength="14" placeholder="(707) 555-0123"></div>`, "US numbers only. We'll text a 6-digit code. Message and data rates may apply.", "phone")}
      <button class="btn" type="submit">Send code</button>
    </form>
    <div id="phoneVerify"></div>
    <p class="hint">Text-message codes can be stolen by SIM swapping, so we recommend an authenticator app for two-step verification and use your phone mainly for recovery.</p>
  </div>
  <div class="card">
    <h2>Sign-in methods</h2>
    <ul class="method-list">
      <li><b>Email and password</b><span>${own ? (own.hash ? "On" : "Not set") : "On (demo password)"}</span></li>
      <li><b>Google</b><span>${s.google ? `Linked <span class="pill">Simulated</span>` : "Not linked"}</span>
        ${s.google ? `<button type="button" class="btn small" data-google="unlink" ${own && !own.hash ? "disabled title='Add a password first so you can still sign in'" : ""}>Unlink</button>` : `<button type="button" class="btn small" data-google="link">Link Google</button>`}</li>
      <li><b>Apple</b><span>Arrives in the test app</span></li>
    </ul>
  </div>
  <div class="card">
    <h2>Where you're signed in</h2>
    <ul class="method-list"><li><b>This device</b><span>${esc(deviceName())} · now</span></li></ul>
    <button type="button" class="btn" data-signout-others>Sign out everywhere else</button>
    <p class="hint">Demo: there are no other devices. In the real app this ends every other session immediately.</p>
  </div>`;
}
function deviceName() {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iPhone or iPad" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Computer";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Browser";
  return `${br} on ${os}`;
}

const NOTIFY = {
  business: [["applicants", "New applicants on your quests"], ["drafts", "Drafts ready for review"], ["messages", "Messages from creators"], ["live", "Scheduled quests going live"], ["receipts", "Receipts and invoices"], ["news", "Product news and tips"]],
  creator: [["matches", "New quests you qualify for"], ["status", "Application updates"], ["feedback", "Draft feedback and approvals"], ["messages", "Messages from businesses"], ["payments", "Payments sent"], ["rank", "Rank-ups and badges"], ["news", "Product news and tips"]]
};
function secNotifications() {
  const s = mine(), list = NOTIFY[viewAs.type], txt = !!(s.phone && s.phoneVerified);
  const on = (k, ch) => s.notify[k + ":" + ch] ?? (ch === "email" ? k !== "news" : false);
  return `
  <div class="card">
    <h2>Where we send notifications</h2>
    <p>Email: <b>${esc(s.notifyEmail || loginEmail())}</b> ${s.notifyEmail ? `<span class="pill ok">Verified</span> <button type="button" class="linkbtn" data-notify-reset>Use my sign-in email</button>` : `<span class="muted small">(your sign-in email)</span>`}</p>
    <form class="form" id="notifyEmailForm" novalidate>
      ${field("Send notifications to a different email", `<input name="email" type="email" autocomplete="email" maxlength="254">`, "Useful for a shared inbox like marketing@yourbusiness.com. Sign-in and security emails still go to your sign-in email.", "email")}
      <button class="btn" type="submit">Send code</button>
    </form>
    <div id="notifyVerify"></div>
    <p>Text messages: ${txt ? `<b>${maskPhone(s.phone)}</b>` : `<span class="muted">add a verified phone under <a href="#/settings/security">Sign-in & security</a> to turn on texts</span>`}</p>
  </div>
  <form class="card form" id="notifyForm">
    <h2>What we send</h2>
    <div class="table-wrap"><table class="xp-table notify-table">
      <thead><tr><th scope="col">Notification</th><th scope="col">Email</th><th scope="col">Text</th></tr></thead>
      <tbody>
        <tr><td>Security alerts (new sign-ins, password or email changes)</td><td><input type="checkbox" checked disabled aria-label="Security alerts by email, always on"></td><td><input type="checkbox" ${txt ? "checked" : ""} disabled aria-label="Security alerts by text"></td></tr>
        ${list.map(([k, l]) => `<tr><td>${l}</td><td><input type="checkbox" name="${k}:email" ${on(k, "email") ? "checked" : ""} aria-label="${l} by email"></td><td><input type="checkbox" name="${k}:text" ${on(k, "text") && txt ? "checked" : ""} ${txt ? "" : "disabled"} aria-label="${l} by text"></td></tr>`).join("")}
      </tbody></table></div>
    <p class="hint">Security alerts are always on. Every marketing email has a one-click unsubscribe link.</p>
    <button class="btn primary" type="submit">Save notification settings</button>
  </form>`;
}

function secBilling() {
  const s = mine(), b = findBiz(viewAs.id);
  return `
  <div class="card">
    <h2>Plan</h2>
    <form class="form" id="planPick">
      <div class="plan-pick">${[["Plus", "Up to 2 open quests"], ["Pro", "Up to 10 open quests, performance bonuses"], ["Enterprise", "Unlimited quests, team seats, custom pricing"]].map(([n, d]) => `
        <label class="plan-opt"><input type="radio" name="plan" value="${n}" ${b.plan === n ? "checked" : ""}><span><b>${n}</b><small>${d}</small></span></label>`).join("")}</div>
      <button class="btn" type="submit">Change plan</button>
      <p class="hint">Prices are still being set. Nothing is charged in the demo.</p>
    </form>
  </div>
  <div class="card">
    <h2>Payment method</h2>
    ${s.card ? `<p><b>${esc(s.card)}</b> <span class="pill">Test card</span> <button type="button" class="linkbtn" data-card="remove">Remove</button></p>` : `<p class="muted">None on file.</p>`}
    <button type="button" class="btn" data-card="add">${s.card ? "Replace card" : "Add a card"}</button>
    <p class="hint">In the real app, card details go straight to Stripe in a secure form. GuildPost never sees or stores your card number. Quest funds are charged when you fund a quest, not at sign-up.</p>
  </div>
  <form class="card form" id="billingForm" novalidate>
    <div class="error-summary" role="alert" tabindex="-1" hidden></div>
    <h2>Billing details</h2>
    ${field("Billing contact name", `<input name="bname" autocomplete="name" maxlength="60" value="${esc(s.billing.name || (b.contact && b.contact.name) || "")}">`, "", "bname")}
    ${field("Billing email (receipts and invoices)", `<input name="bemail" type="email" autocomplete="email" maxlength="254" value="${esc(s.billing.email || loginEmail())}">`, "", "bemail")}
    ${field("Legal business name on invoices", `<input name="blegal" autocomplete="organization" maxlength="120" value="${esc(s.billing.legal || b.legalName || b.name)}">`, "", "blegal")}
    ${addressFields("ba", s.billing.address, "Billing address")}
    <button class="btn primary" type="submit">Save billing details</button>
  </form>
  <div class="card"><h2>Invoices</h2><p class="muted">No invoices yet. When you fund a quest, the receipt appears here and goes to your billing email.</p></div>`;
}

function secPayouts() {
  const s = mine();
  return `
  <div class="card">
    <h2>Where we send your pay</h2>
    ${s.bank ? `<p><b>${esc(s.bank)}</b> <span class="pill">Test account</span> <button type="button" class="linkbtn" data-bank="remove">Remove</button></p>` : `<p class="muted">Not set up yet. You need this before your first payout.</p>`}
    <button type="button" class="btn" data-bank="add">${s.bank ? "Change payout account" : "Set up payouts"}</button>
    <p class="hint">In the real app, Stripe collects your bank details and tax information (Form W-9) in a secure form, so GuildPost never stores your bank account or Social Security number. If you're paid above the IRS reporting threshold in a year, you'll receive a 1099 form.</p>
  </div>
  <form class="card form" id="mailingForm" novalidate>
    <div class="error-summary" role="alert" tabindex="-1" hidden></div>
    <h2>Mailing address</h2>
    <p class="hint">Used for tax forms and shipping products from quests. Never shown publicly; a business sees it only if a quest you've accepted ships you a product.</p>
    ${addressFields("ma", s.mailing, "Mailing address")}
    <button class="btn primary" type="submit">Save address</button>
  </form>`;
}

function secPrivacy() {
  const own = ownAccount();
  return `
  ${window.dirSettingsCard ? dirSettingsCard() : ""}
  <div class="card">
    <h2>Storage on this device</h2>
    <p>Current choice: <b>${{ all: "All", necessary: "Necessary only", none: "None" }[consent] || "Not chosen"}</b></p>
    <button type="button" class="btn" data-open="cookies">Change storage choices</button>
  </div>
  <div class="card">
    <h2>Download your data</h2>
    <p>Get a copy of your profile, settings, quests and messages as a file. Passwords, codes and secret keys are left out.</p>
    <button type="button" class="btn" data-export>Download my data (JSON)</button>
  </div>
  <div class="card danger-zone">
    <h2>Delete your account</h2>
    <p>This removes your profile, settings and sign-in methods. In the real app, records of paid quests are kept as long as tax law requires, and deletion finishes within 30 days. Open quests must be finished or cancelled first.</p>
    ${own ? `<form class="form" id="deleteForm" novalidate>
      ${field(`Type DELETE to confirm`, `<input name="confirm" autocomplete="off" autocapitalize="characters" maxlength="10">`, "", "confirm")}
      ${mine().mfa && mine().mfa.enabled ? field("Code from your authenticator app", `<input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6">`, "", "code") : ""}
      <button class="btn danger" type="submit">Delete my account</button>
    </form>` : `<p class="hint">Sample accounts can't be deleted. Create your own account to try this.</p>`}
  </div>
  <div class="card"><h2>Your privacy</h2><p><a href="#/legal/privacy">Privacy Policy</a> · <a href="#/legal/cookies">Cookie & storage notice</a></p></div>`;
}

/* Generic 6-digit code check used for email and phone changes. */
let codeCheck = null; // { kind, target, code, expires, tries, onOk }
function codeBox(where, label, inboxText) {
  $(where).innerHTML = `
    <div class="demo-inbox"><b>Demo ${label === "text" ? "text message" : "inbox"}</b><p>${inboxText} <b class="code">${codeCheck.code}</b></p></div>
    <form class="form" id="codeCheckForm" novalidate>
      <div class="field" data-field="code"><label>6-digit code <input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><p class="err" hidden></p></div>
      <button class="btn primary" type="submit">Confirm</button>
    </form>`;
  const f = $("#codeCheckForm"); f.code.focus();
  f.addEventListener("submit", e => {
    e.preventDefault();
    if (Date.now() > codeCheck.expires) return setErrors(f, { code: "That code expired. Send a new one." });
    if (++codeCheck.tries > 5) return setErrors(f, { code: "Too many tries. Send a new code." });
    if (f.code.value.trim() !== codeCheck.code) return setErrors(f, { code: "That code doesn't match." });
    const done = codeCheck.onOk; codeCheck = null; done();
  });
}
const newCode = (kind, target, onOk) => { codeCheck = { kind, target, code: randomCode(), expires: Date.now() + 10 * 60e3, tries: 0, onOk }; };

function bindSettings(parts) {
  const s = mine(), own = ownAccount();
  const pf = $("#profileForm");
  if (pf) pf.addEventListener("submit", e => {
    e.preventDefault();
    const f = pf.elements;
    if (f.pname.value.trim().length < 2) return setErrors(pf, { pname: "Enter a name." });
    if (f.website && f.website.value && !/^https?:\/\/\S+\.\S{2,}/.test(f.website.value)) return setErrors(pf, { website: "Enter a full address starting with https://" });
    setErrors(pf, {});
    if (isBiz()) {
      const b = findBiz(viewAs.id), patch = { name: f.pname.value.trim(), about: f.about.value.trim(), website: f.website.value.trim(), city: f.city.value.trim() };
      Object.assign(b, patch);
      if (own) { own.profile = b; saveAccounts(); } else { s.profile = Object.assign(s.profile || {}, patch); saveSettings(); }
    } else {
      const patch = { name: f.pname.value.trim(), city: f.city.value.trim(), bio: f.bio.value.trim() };
      saveCreator(viewAs.id, patch);
      if (own) { Object.assign(own.profile, patch); Object.assign(FEATURED_CREATORS.find(c => c.id === viewAs.id), patch); saveAccounts(); }
    }
    fillViewAs(); toast("Profile saved");
  });
  const ef = $("#emailForm");
  if (ef) ef.addEventListener("submit", async e => {
    e.preventDefault();
    const em = emailNorm(ef.email.value);
    if (!emailOk(em)) return setErrors(ef, { email: "Enter an email address." });
    if (em === own.email) return setErrors(ef, { email: "That's already your sign-in email." });
    if (emailTaken(em)) return setErrors(ef, { email: "That email can't be used. Try another." });
    if (own.hash) { const h = await hashPassword(ef.current.value, own.salt); if (!sameHash(h.hash, own.hash)) return setErrors(ef, { current: "That password isn't right." }); }
    setErrors(ef, {}); ef.current.value = "";
    newCode("email", em, () => { own.email = em; saveAccounts(); toast("Sign-in email changed. A notice went to your old address."); render(true); });
    codeBox("#emailVerify", "email", `To ${esc(em)}: your GuildPost code is`);
  });

  const pw = $("#pwForm");
  if (pw) pw.addEventListener("submit", async e => {
    e.preventDefault();
    const errs = {};
    if (own.hash) { const h = await hashPassword(pw.current.value, own.salt); if (!sameHash(h.hash, own.hash)) errs.current = "That password isn't right."; }
    const pp = passwordProblems(pw.newpw.value, { email: own.email, name: (own.profile.contact || own.profile).name });
    if (pp.length) errs.newpw = pp[0];
    if (!setErrors(pw, errs)) return;
    Object.assign(own, await hashPassword(pw.newpw.value)); saveAccounts();
    pw.reset(); toast("Password changed. Other devices were signed out.");
    render(true);
  });

  const setup = $("[data-mfa-setup]");
  if (setup) setup.addEventListener("click", () => {
    const secret = base32(crypto.getRandomValues(new Uint8Array(20)));
    const label = encodeURIComponent("GuildPost:" + loginEmail());
    const uri = `otpauth://totp/${label}?secret=${secret}&issuer=GuildPost&algorithm=SHA1&digits=6&period=30`;
    setup.hidden = true;
    $("#mfaSetup").innerHTML = `
      <ol class="setup-steps">
        <li><b>Get an app.</b> Any authenticator app works: Google Authenticator, Microsoft Authenticator, 1Password, Authy and others.</li>
        <li><b>Scan this code</b> in the app.
          <div class="qr">${qrSVG(uri)}</div>
          <details><summary>Can't scan? Enter this key instead</summary><p class="key"><code>${secret.match(/.{1,4}/g).join(" ")}</code></p><p class="hint">Account: GuildPost (${esc(loginEmail())}). Type: time-based.</p></details></li>
        <li><b>Enter the 6-digit code</b> the app shows.
          <form class="form" id="mfaConfirm" novalidate>
            <div class="field" data-field="code"><label>Code <input name="code" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><p class="err" hidden></p></div>
            <button class="btn primary" type="submit">Turn on</button>
          </form></li>
      </ol>
      <p class="hint">Demo: the secret key is kept in this browser. In the real app it's encrypted on the server.</p>`;
    const f = $("#mfaConfirm"); f.code.focus();
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const step = /^\d{6}$/.test(f.code.value) ? await checkTotp({ secret }, f.code.value) : 0;
      if (!step) return setErrors(f, { code: "That code doesn't match. Check you scanned the code above, and that your phone sets its clock automatically." });
      const codes = makeRecoveryCodes();
      s.mfa = { enabled: true, secret, lastStep: step, added: new Date().toISOString(), recovery: await Promise.all(codes.map(c => sha256(c.replace("-", "")))) };
      saveSettings();
      showRecovery(codes, "Two-step verification is on");
    });
  });
  const mm = $("#mfaManage");
  if (mm) mm.addEventListener("submit", async e => {
    e.preventDefault();
    const which = e.submitter ? e.submitter.dataset.mfa : "regen";
    const step = /^\d{6}$/.test(mm.code.value) ? await checkTotp(s.mfa, mm.code.value) : 0;
    if (!step) return setErrors(mm, { code: "Enter the current code from your app." });
    s.mfa.lastStep = step;
    if (which === "off") { delete s.mfa; saveSettings(); toast("Two-step verification is off"); render(true); return; }
    const codes = makeRecoveryCodes();
    s.mfa.recovery = await Promise.all(codes.map(c => sha256(c.replace("-", "")))); saveSettings();
    showRecovery(codes, "New recovery codes");
  });

  const ph = $("#phoneForm");
  if (ph) ph.addEventListener("submit", e => {
    e.preventDefault();
    const digits = ph.phone.value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
    if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return setErrors(ph, { phone: "Enter a 10-digit US mobile number." });
    setErrors(ph, {});
    const e164 = "+1" + digits;
    newCode("phone", e164, () => { s.phone = e164; s.phoneVerified = true; saveSettings(); toast("Phone number verified"); render(true); });
    codeBox("#phoneVerify", "text", `To ${fmtPhone(e164)}: Your GuildPost code is`);
  });

  const nef = $("#notifyEmailForm");
  if (nef) nef.addEventListener("submit", e => {
    e.preventDefault();
    const em = emailNorm(nef.email.value);
    if (!emailOk(em)) return setErrors(nef, { email: "Enter an email address." });
    setErrors(nef, {});
    newCode("notify", em, () => { s.notifyEmail = em; saveSettings(); toast("Notification email verified"); render(true); });
    codeBox("#notifyVerify", "email", `To ${esc(em)}: confirm notifications for GuildPost with code`);
  });
  const nf = $("#notifyForm");
  if (nf) nf.addEventListener("submit", e => {
    e.preventDefault();
    nf.querySelectorAll("input[name]").forEach(i => { s.notify[i.name] = i.checked; });
    saveSettings(); toast("Notification settings saved");
  });

  const bf = $("#billingForm");
  if (bf) bf.addEventListener("submit", e => {
    e.preventDefault();
    const f = bf.elements, a = readAddress(f, "ba"), errs = addressErrors(a, "ba");
    if (!emailOk(emailNorm(f.bemail.value))) errs.bemail = "Enter a billing email.";
    if (!setErrors(bf, errs)) return;
    s.billing = { name: f.bname.value.trim(), email: emailNorm(f.bemail.value), legal: f.blegal.value.trim(), address: a };
    saveSettings(); toast("Billing details saved");
  });
  const pp = $("#planPick");
  if (pp) pp.addEventListener("submit", e => {
    e.preventDefault();
    const b = findBiz(viewAs.id); b.plan = pp.plan.value;
    if (own) { own.profile = b; saveAccounts(); } else { s.profile = Object.assign(s.profile || {}, { plan: b.plan }); saveSettings(); }
    fillViewAs(); toast(`Plan changed to ${b.plan}`);
  });
  const mf = $("#mailingForm");
  if (mf) mf.addEventListener("submit", e => {
    e.preventDefault();
    const a = readAddress(mf.elements, "ma"), errs = addressErrors(a, "ma");
    if (!setErrors(mf, errs)) return;
    s.mailing = a; saveSettings(); toast("Mailing address saved");
  });

  const df = $("#deleteForm");
  if (df) df.addEventListener("submit", async e => {
    e.preventDefault();
    if (df.confirm.value.trim() !== "DELETE") return setErrors(df, { confirm: "Type DELETE in capital letters." });
    if (s.mfa && s.mfa.enabled) { const step = /^\d{6}$/.test(df.code.value) ? await checkTotp(s.mfa, df.code.value) : 0; if (!step) return setErrors(df, { code: "Enter the current code from your app." }); }
    const key = meKey(), i = accounts.indexOf(own);
    accounts.splice(i, 1); saveAccounts();
    delete settingsAll[key]; saveSettings();
    const list = own.type === "business" ? BUSINESSES : FEATURED_CREATORS;
    list.splice(list.findIndex(x => x.id === own.id), 1);
    switchView("guest:", true);
    toast("Your account was deleted"); location.hash = "#/";
  });
}

function showRecovery(codes, title) {
  const text = `GuildPost recovery codes for ${loginEmail()}\nEach code works once. Keep them somewhere safe.\n\n${codes.join("\n")}\n`;
  const box = document.createElement("div");
  box.className = "modal-back";
  box.innerHTML = `<div class="modal card" role="dialog" aria-modal="true" aria-labelledby="recTitle">
    <h2 id="recTitle">${title}</h2>
    <p>Save these recovery codes. If you lose your phone, each one gets you in once. <b>This is the only time we'll show them.</b></p>
    <ul class="codes">${codes.map(c => `<li><code>${c}</code></li>`).join("")}</ul>
    <div class="form-actions"><button type="button" class="btn" data-rec="download">Download</button><button type="button" class="btn" data-rec="copy">Copy</button></div>
    <label class="inline-check"><input type="checkbox" id="recSaved"> <span>I've saved my recovery codes</span></label>
    <button type="button" class="btn primary block" id="recDone" disabled>Done</button></div>`;
  document.body.appendChild(box);
  box.querySelector("#recSaved").addEventListener("change", e => { box.querySelector("#recDone").disabled = !e.target.checked; });
  box.querySelector("#recDone").addEventListener("click", () => { box.remove(); render(true); });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-rec]"); if (!b) return;
    if (b.dataset.rec === "copy") navigator.clipboard?.writeText(text).then(() => toast("Copied"), () => toast("Copy failed"));
    else { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" })); a.download = "guildpost-recovery-codes.txt"; a.click(); }
  });
  box.querySelector("[data-rec=download]").focus();
}

/* Buttons that don't belong to one form. */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-google],[data-card],[data-bank],[data-phone-remove],[data-notify-reset],[data-signout-others],[data-export]");
  if (!t) return;
  const s = mine(), own = ownAccount();
  if (t.dataset.google === "link") { s.google = true; saveSettings(); toast("Google linked (simulated)"); render(true); }
  else if (t.dataset.google === "unlink") { delete s.google; saveSettings(); toast("Google unlinked"); render(true); }
  else if (t.dataset.card === "add") { s.card = "Visa ending 4242"; saveSettings(); toast("Card added (Stripe test card)"); render(true); }
  else if (t.dataset.card === "remove") { delete s.card; saveSettings(); render(true); }
  else if (t.dataset.bank === "add") { s.bank = "Checking account ending 6789"; saveSettings(); toast("Payout account added (test)"); render(true); }
  else if (t.dataset.bank === "remove") { delete s.bank; saveSettings(); render(true); }
  else if (t.hasAttribute("data-phone-remove")) { delete s.phone; delete s.phoneVerified; Object.keys(s.notify).forEach(k => { if (k.endsWith(":text")) s.notify[k] = false; }); saveSettings(); toast("Phone number removed"); render(true); }
  else if (t.hasAttribute("data-notify-reset")) { delete s.notifyEmail; saveSettings(); render(true); }
  else if (t.hasAttribute("data-signout-others")) toast("Signed out of all other devices");
  else if (t.hasAttribute("data-export")) {
    const key = meKey(), [type, id] = key.split(":");
    const safe = JSON.parse(JSON.stringify(s)); if (safe.mfa) safe.mfa = { enabled: safe.mfa.enabled, added: safe.mfa.added, recoveryCodesLeft: safe.mfa.recovery.length };
    const data = {
      exported: new Date().toISOString(), note: "GuildPost demo export. Passwords, secret keys and recovery codes are not included.",
      account: { type, signInEmail: loginEmail(key), created: own?.created || null, signInMethods: { password: own ? !!own.hash : true, google: !!s.google } },
      profile: type === "business" ? findBiz(id) : creator(id), settings: safe,
      quests: type === "business" ? quests.filter(q => q.businessId === id) : [],
      workrooms: Object.fromEntries(Object.entries(trackers).filter(([k]) => type === "creator" ? k.endsWith(":" + id) : quests.some(q => q.businessId === id && k.startsWith(q.id + ":"))))
    };
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "guildpost-my-data.json"; a.click();
    toast("Your data file is downloading");
  }
});

/* ---------- plug into the router ---------- */
const baseRoutes = window.ROUTES, baseAfter = window.afterRender;
window.ROUTES = (parts, params) => Object.assign(baseRoutes(parts, params), {
  settings: () => pageSettings(parts),
  signin: parts[1] === "code" ? pageMfa : baseRoutes(parts, params).signin
});
window.afterRender = (parts, params) => {
  if (parts[0] === "signin" && parts[1] === "code") { bindMfa(); return; }
  baseAfter(parts, params);
  if (parts[0] === "settings" && !isGuest()) bindSettings(parts);
};
