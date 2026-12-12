/* ============================================================
   GuildPost demo — accounts: Merchant and Adventurer sign-up, email
   code check, sign in, password reset, sign out.
   Demo only: accounts live in this browser (with "All" storage) and
   passwords are stored only as salted PBKDF2 hashes, never as text.
   No MFA or captcha here: those need outside services and arrive in
   the real app.
   ============================================================ */

const PW_MIN = 15;            // NIST SP 800-63B-4: 15+ when a password is the only factor
const PW_MAX = 128;
const PBKDF2_ITER = 600000;   // OWASP guidance for PBKDF2-HMAC-SHA256
const MAX_FAILS = 5, LOCK_MIN = 15;

const accounts = store.init("accounts", []);
const saveAccounts = () => store.set("accounts", accounts);
const fails = {};             // { email: [timestamps] } — server-side in the real app

/* Put accounts created in this browser into the demo's lists. */
accounts.forEach(a => {
  if (a.type === "business" && !findBiz(a.id)) BUSINESSES.push(a.profile);
  if (a.type === "creator" && !FEATURED_CREATORS.find(c => c.id === a.id)) FEATURED_CREATORS.push(a.profile);
});
window.saveAccountBiz = b => { const a = accounts.find(x => x.id === b.id); if (a) { a.profile = b; saveAccounts(); } };

/* ---------- password hashing (Web Crypto) ---------- */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function hashPassword(pw, saltB64) {
  const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITER }, key, 256);
  return { salt: b64(salt), hash: b64(bits), iter: PBKDF2_ITER };
}
function sameHash(a, b) { // compare without stopping at the first difference
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const emailNorm = e => String(e || "").trim().toLowerCase();
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;
const emailTaken = e => !!accounts.find(a => a.email === e) || !!DEMO_LOGINS[e];
const randomCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");

/* Password rules: length first, no composition rules, block common or guessable ones. */
function passwordProblems(pw, ctx = {}) {
  const p = [];
  const low = pw.toLowerCase();
  if (pw.length < PW_MIN) p.push(`Use at least ${PW_MIN} characters (you have ${pw.length}).`);
  if (pw.length > PW_MAX) p.push(`Use ${PW_MAX} characters or fewer.`);
  if (COMMON_PASSWORDS.some(c => low === c || (c.length >= 8 && low.includes(c)))) p.push("This is a commonly used password. Try a few random words.");
  if (/^(.)\1+$/.test(pw)) p.push("Don't repeat a single character.");
  const local = (ctx.email || "").split("@")[0];
  if (local.length >= 4 && low.includes(local.toLowerCase())) p.push("Don't include your email address.");
  if (ctx.name && ctx.name.length >= 4 && low.includes(ctx.name.toLowerCase().split(" ")[0])) p.push("Don't include your name.");
  return p;
}
function strength(pw) {
  if (!pw) return { label: "", level: 0 };
  if (pw.length < PW_MIN) return { label: "Too short", level: 1 };
  if (passwordProblems(pw).length) return { label: "Too easy to guess", level: 1 };
  if (pw.length < 20) return { label: "Good", level: 2 };
  if (pw.length < 28) return { label: "Strong", level: 3 };
  return { label: "Very strong", level: 4 };
}

/* ---------- shared form pieces ---------- */
const field = (label, input, hint = "", id = "") =>
  `<div class="field" ${id ? `data-field="${id}"` : ""}><label>${label}${input}</label>${hint ? `<p class="hint">${hint}</p>` : ""}<p class="err" hidden></p></div>`;
const pwField = (name, auto, label = "Password") => `
  <div class="field" data-field="${name}">
    <label for="${name}In">${label}</label>
    <div class="pw-wrap">
      <input id="${name}In" name="${name}" type="password" autocomplete="${auto}" maxlength="${PW_MAX}" ${auto === "new-password" ? `minlength="${PW_MIN}" aria-describedby="${name}Hint ${name}Meter"` : ""} required spellcheck="false" autocapitalize="off">
      <button type="button" class="pw-toggle" aria-controls="${name}In" aria-pressed="false">Show</button>
    </div>
    ${auto === "new-password" ? `<p class="hint" id="${name}Hint">At least ${PW_MIN} characters. A few random words is easiest to remember, e.g. <i>copper lantern rainy tuesday</i>. Pasting from a password manager works. Demo: don't use a real password.</p>
    <div class="meter" id="${name}Meter" aria-live="polite"><span></span><b></b></div>` : ""}
    <p class="err" hidden></p>
  </div>`;
const agree = (name, text, required = true) => `<div class="field" data-field="${name}"><label class="inline-check"><input type="checkbox" name="${name}" ${required ? "required" : ""}> <span>${text}</span></label><p class="err" hidden></p></div>`;
const stateSelect = (name = "state", val = "CA") => `<select name="${name}" autocomplete="address-level1">${US_STATES.map(s => `<option ${s === val ? "selected" : ""}>${s}</option>`).join("")}</select>`;

function setErrors(form, errs) {
  form.querySelectorAll(".field").forEach(f => { const e = f.querySelector(".err"); if (e) { e.hidden = true; e.textContent = ""; } f.querySelectorAll("input,select,textarea").forEach(i => i.removeAttribute("aria-invalid")); });
  const sum = form.querySelector(".error-summary");
  const list = Object.entries(errs);
  if (!list.length) { if (sum) sum.hidden = true; return true; }
  list.forEach(([k, msg]) => {
    const f = form.querySelector(`[data-field="${k}"]`); if (!f) return;
    const e = f.querySelector(".err"); e.hidden = false; e.textContent = msg;
    f.querySelectorAll("input,select,textarea").forEach(i => i.setAttribute("aria-invalid", "true"));
  });
  if (sum) {
    sum.hidden = false;
    sum.innerHTML = `<h3>Please fix ${list.length} thing${list.length > 1 ? "s" : ""}:</h3><ul>${list.map(([k, m]) => `<li><a href="#" data-focus="${k}">${esc(m)}</a></li>`).join("")}</ul>`;
    sum.focus();
  }
  return false;
}

/* ---------- pages ---------- */
function pageJoin() {
  if (!isGuest()) return `<div class="wrap page narrow"><div class="card center"><h1>You're signed in</h1><p>Sign out first to create another account.</p><button type="button" class="btn" data-signout>Sign out</button></div></div>`;
  return `
  <div class="wrap page auth">
    <div class="page-head center"><h1>Join GuildPost</h1><p class="greet">Choose the account that fits. Each email can hold one account.</p></div>
    <div class="choices">
      <a class="choice" href="#/join/merchant">
        <span class="choice-ico" aria-hidden="true">${bizMark({ name: "M" })}</span>
        <h2>Merchant <small>For businesses</small></h2>
        <p>Post quests, review drafts and pay only for approved content.</p>
        <span class="btn primary">Create a Merchant account</span>
      </a>
      <a class="choice" href="#/join/adventurer">
        <span class="choice-ico" aria-hidden="true">${rankEmblem("recruit", 44)}</span>
        <h2>Adventurer <small>For creators</small></h2>
        <p>Take paid quests, earn XP and rise from Recruit to Elite. Always free.</p>
        <span class="btn gold">Become an Adventurer</span>
      </a>
    </div>
    ${window.socialPrefill ? `<p class="center notice-soft">Continuing with ${esc(window.socialPrefill.provider)} as <b>${esc(window.socialPrefill.email)}</b>. Pick an account type.</p>` : `<div class="choices-social"><button type="button" class="btn" data-join-google>Continue with Google</button></div>`}
    <p class="center">Already have an account? <a href="#/signin">Sign in</a></p>
  </div>`;
}
document.addEventListener("click", e => { if (e.target.closest("[data-join-google]")) openSocial("Google"); });

const STEPS_MERCHANT = ["Your account", "Your business", "Plan & terms"];
const STEPS_ADVENTURER = ["Your account", "Your profile", "Your socials", "Terms"];
const stepper = steps => `<ol class="stepper" aria-label="Sign-up steps">${steps.map((s, i) => `<li data-stepdot="${i}"><span>${i + 1}</span>${s}</li>`).join("")}</ol>`;
const navButtons = (last, submitLabel) => `
  <div class="form-actions">
    <button type="button" class="btn" data-step-back>Back</button>
    ${last ? `<button type="submit" class="btn primary lg">${submitLabel}</button>` : `<button type="button" class="btn primary lg" data-step-next>Continue</button>`}
  </div>`;

function pageJoinMerchant() {
  if (!isGuest()) return pageJoin();
  return `
  <div class="wrap page auth narrow">
    <a class="back" href="#/join">← Account types</a>
    <h1>Create a Merchant account</h1>
    ${stepper(STEPS_MERCHANT)}
    <form class="card form signup" id="signupForm" data-kind="merchant" novalidate>
      <div class="error-summary" role="alert" tabindex="-1" hidden></div>
      <fieldset data-step="0"><legend>Your account</legend>
        ${field("Your full name", `<input name="name" autocomplete="name" data-max="60" required>`, "", "name")}
        ${field("Work email", `<input name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>`, "We'll send a 6-digit code to confirm it.", "email")}
        ${pwField("password", "new-password")}
        ${field("Your role", `<select name="role" autocomplete="organization-title"><option>Owner</option><option>Manager</option><option>Marketing</option><option>Agency acting for the business</option></select>`, "", "role")}
        ${navButtons(false)}
      </fieldset>
      <fieldset data-step="1" hidden><legend>Your business</legend>
        ${field("Business name (shown to creators)", `<input name="biz" autocomplete="organization" data-max="80" required>`, "", "biz")}
        ${field("Legal name, if different", `<input name="legal" data-max="120">`, "As registered with your state. Used for verification and agreements.", "legal")}
        ${field("Category", `<select name="category">${Object.entries(CATEGORIES).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>`, "", "category")}
        <div class="row3">
          ${field("City", `<input name="city" autocomplete="address-level2" data-max="60" required>`, "", "city")}
          ${field("State", stateSelect(), "", "state")}
          ${field("ZIP code", `<input name="zip" autocomplete="postal-code" inputmode="numeric" maxlength="5" required>`, "", "zip")}
        </div>
        <div class="row3">
          ${field("Website (optional)", `<input name="website" type="url" autocomplete="url" placeholder="https://" maxlength="200">`, "", "website")}
          ${field("Business phone (optional)", `<input name="phone" type="tel" autocomplete="tel" maxlength="20">`, "", "phone")}
        </div>
        <div class="field"><label class="inline-check"><input type="checkbox" name="alcohol"> <span>We make, sell or serve alcohol</span></label></div>
        <div class="alcohol-fields" hidden>
          <div class="row3">
            ${field("License type", `<select name="licType"><option value="">Choose…</option><option>Type 02 · Winegrower</option><option>Type 20 · Off-sale beer & wine</option><option>Type 21 · Off-sale general</option><option>Type 41 · On-sale beer & wine (eating place)</option><option>Type 47 · On-sale general (eating place)</option><option>Other / outside California</option></select>`, "", "licType")}
            ${field("License number", `<input name="licNo" inputmode="numeric" maxlength="10">`, "You can add it later. It's needed before posting alcohol quests.", "licNo")}
          </div>
        </div>
        ${field("About your business (optional)", `<textarea name="about" rows="3" data-max="300"></textarea>`, "", "about")}
        ${navButtons(false)}
      </fieldset>
      <fieldset data-step="2" hidden><legend>Plan and terms</legend>
        <div class="plan-pick" data-field="plan">
          ${[["Plus", "Up to 2 open quests"], ["Pro", "Up to 10 open quests, performance bonuses"], ["Enterprise", "Unlimited quests, team seats. We'll contact you about pricing."]].map(([n, d], i) => `
            <label class="plan-opt"><input type="radio" name="plan" value="${n}" ${i === 1 ? "checked" : ""}><span><b>${n}</b><small>${d}</small></span></label>`).join("")}
          <p class="hint">Prices are still being set. Nothing is charged in the demo; in the real app you can change plans any time.</p>
        </div>
        ${agree("authorized", "I'm authorized to create this account for the business and I'm 18 or older.")}
        ${agree("terms", `I agree to the <a href="#/legal/terms" target="_blank" rel="noopener">Terms of Service</a>, <a href="#/legal/merchant" target="_blank" rel="noopener">Merchant Terms</a> and <a href="#/legal/privacy" target="_blank" rel="noopener">Privacy Policy</a> <span class="muted">(drafts)</span>.`)}
        ${agree("news", "Send me occasional product updates (optional).", false)}
        ${navButtons(true, "Create Merchant account")}
      </fieldset>
    </form>
    ${securityNote()}
  </div>`;
}

function pageJoinAdventurer() {
  if (!isGuest()) return pageJoin();
  const maxDob = new Date(); maxDob.setFullYear(maxDob.getFullYear() - 18);
  return `
  <div class="wrap page auth narrow">
    <a class="back" href="#/join">← Account types</a>
    <h1>Become an Adventurer</h1>
    ${stepper(STEPS_ADVENTURER)}
    <form class="card form signup" id="signupForm" data-kind="adventurer" novalidate>
      <div class="error-summary" role="alert" tabindex="-1" hidden></div>
      <fieldset data-step="0"><legend>Your account</legend>
        ${field("Your name (shown on your profile)", `<input name="name" autocomplete="name" data-max="60" required>`, "", "name")}
        ${field("Email", `<input name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>`, "We'll send a 6-digit code to confirm it. It's never shown publicly.", "email")}
        ${pwField("password", "new-password")}
        ${field("Date of birth", `<input name="dob" type="date" autocomplete="bday" max="${maxDob.toISOString().slice(0, 10)}" required>`, "You must be 18+. Alcohol quests need 21+. Both are confirmed by ID before your first quest. Never shown publicly.", "dob")}
        ${navButtons(false)}
      </fieldset>
      <fieldset data-step="1" hidden><legend>Your profile</legend>
        ${field("Public handle", `<div class="prefix"><span>@</span><input name="handle" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="30" required></div>`, "3–30 letters, numbers, dots or underscores.", "handle")}
        <div class="row3">
          ${field("City", `<input name="city" autocomplete="address-level2" data-max="60" required>`, "", "city")}
          ${field("State", stateSelect(), "", "state")}
          ${field("ZIP code", `<input name="zip" autocomplete="postal-code" inputmode="numeric" maxlength="5" required>`, "Used to match local quests. Only your city is shown.", "zip")}
        </div>
        <fieldset class="field" data-field="niches"><legend>What you make content about (pick 1–3)</legend>
          <div class="checkrow">${NICHES.map(n => `<label class="inline"><input type="checkbox" name="niche" value="${n}"> ${n}</label>`).join("")}</div>
          <p class="err" hidden></p>
        </fieldset>
        ${field("Something else? (optional)", `<input name="otherNiche" data-max="40" placeholder="e.g. pets, books">`, "", "otherNiche")}
        ${field("Short bio (optional)", `<textarea name="bio" rows="3" data-max="300"></textarea>`, "", "bio")}
        ${navButtons(false)}
      </fieldset>
      <fieldset data-step="2" hidden><legend>Connect your socials</legend>
        <p class="hint">In the app you sign in to each platform and approve read-only access. We read your follower count and engagement, and never see your password. Demo: connecting is simulated with sample numbers.</p>
        <ul class="connect-list">${Object.entries(PLATFORMS).map(([k, n]) => `
          <li data-plat="${k}"><b>${n}</b><span class="conn-status muted">Not connected</span><button type="button" class="btn small" data-connect="${k}">Connect</button></li>`).join("")}</ul>
        <div class="field"><label class="inline-check"><input type="checkbox" name="placement" checked> <span>Check me for placement at a higher starting rank ${info("rank")}</span></label></div>
        <div id="placementOut" class="notice-soft" hidden></div>
        <p class="hint">You can skip this and connect later, but you need at least one account to take quests.</p>
        ${navButtons(false)}
      </fieldset>
      <fieldset data-step="3" hidden><legend>Terms</legend>
        ${agree("terms", `I agree to the <a href="#/legal/terms" target="_blank" rel="noopener">Terms of Service</a>, <a href="#/legal/adventurer" target="_blank" rel="noopener">Adventurer Terms</a> and <a href="#/legal/privacy" target="_blank" rel="noopener">Privacy Policy</a> <span class="muted">(drafts)</span>.`)}
        ${agree("disclose", "I'll clearly label every sponsored post (#ad or the platform's Paid Partnership tag).")}
        ${agree("news", "Send me new quests near me and product updates (optional).", false)}
        ${navButtons(true, "Create Adventurer account")}
      </fieldset>
    </form>
    ${securityNote()}
  </div>`;
}

const securityNote = () => `
  <details class="card sec-note"><summary>How accounts are protected</summary>
    <ul class="small">
      <li>Passwords need ${PW_MIN}+ characters, with no forced symbols or forced changes, following NIST's current guidance for password-only sign-in. Common passwords are blocked.</li>
      <li>Passwords are stored only as salted, slow hashes (PBKDF2 here), never as readable text.</li>
      <li>Sign-in errors don't reveal whether an email has an account, and repeated failures pause sign-in for ${LOCK_MIN} minutes.</li>
      <li>Coming in the real app: an authenticator app or passkey as a second step (MFA), Sign in with Apple and Google, checks against known breached passwords, and server-side limits. They need outside services, so they're not in this demo.</li>
    </ul></details>`;

/* Email code step (shared by sign-up). */
let pending = null; // { kind, account, code, expires, tries, sentAt, exists }
function pageVerify() {
  if (!pending) return `<div class="wrap page narrow"><div class="card"><p>Nothing to confirm. <a href="#/join">Start sign-up</a></p></div></div>`;
  return `
  <div class="wrap page auth narrow">
    <h1>Check your email</h1>
    <p>We sent a 6-digit code to <b>${esc(pending.account.email)}</b>. It expires in 10 minutes.</p>
    <div class="demo-inbox" role="note"><b>Demo inbox</b>
      ${pending.exists ? `<p>An account already uses this email. In the real app this message says: “Someone tried to create a GuildPost account with your email. If it was you, sign in or reset your password.” No code is sent.</p><a class="btn small" href="#/signin">Go to sign in</a>`
        : `<p>Your GuildPost code is <b class="code">${pending.code}</b></p>`}
    </div>
    <form class="card form" id="codeForm" novalidate>
      <div class="field" data-field="code"><label>6-digit code <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required class="code-input"></label><p class="err" hidden></p></div>
      <div class="form-actions"><button class="btn primary lg" type="submit">Confirm email</button><button class="btn" type="button" data-resend>Send a new code</button></div>
    </form>
    <p class="small muted">Wrong email? <a href="#/join/${pending.kind}">Go back</a> (you'll need to re-enter your password).</p>
  </div>`;
}

function pageSignin(params) {
  const reset = params.get("reset");
  if (reset) return pageReset(params);
  return `
  <div class="wrap page auth narrow">
    <h1>Sign in</h1>
    ${!isGuest() ? `<div class="notice-soft">You're signed in. Signing in again switches accounts.</div>` : ""}
    <form class="card form" id="signinForm" novalidate>
      <div class="error-summary" role="alert" tabindex="-1" hidden></div>
      ${field("Email", `<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>`, "", "email")}
      ${pwField("password", "current-password")}
      <div class="signin-row">
        <label class="inline-check"><input type="checkbox" name="keep"> <span>Keep me signed in on this device</span></label>
        <a href="#/signin?reset=1">Forgot password?</a>
      </div>
      <button class="btn primary lg block" type="submit">Sign in</button>
      <div class="or"><span>or</span></div>
      <button type="button" class="btn block" data-social="Apple">Continue with Apple</button>
      <button type="button" class="btn block" data-social="Google">Continue with Google</button>
    </form>
    <p class="center">New to GuildPost? <a href="#/join">Create an account</a></p>
    <details class="card demo-logins"><summary>Demo accounts</summary>
      <p class="small">Every sample account uses the password <code>${DEMO_PASSWORD}</code>.</p>
      <ul class="small">${Object.entries(DEMO_LOGINS).map(([e, v]) => { const [t, id] = v.split(":"); return `<li><button type="button" class="linkbtn" data-fill="${e}">${e}</button> · ${esc(t === "business" ? findBiz(id).name : creator(id).name)}</li>`; }).join("")}</ul>
    </details>
    ${securityNote()}
  </div>`;
}

let resetState = null; // { email, token, expires }
function pageReset(params) {
  const token = params.get("token");
  if (token && resetState && token === resetState.token && Date.now() < resetState.expires) {
    return `
    <div class="wrap page auth narrow">
      <h1>Choose a new password</h1>
      <form class="card form" id="newPwForm" novalidate>
        <div class="error-summary" role="alert" tabindex="-1" hidden></div>
        <input type="email" name="email" value="${esc(resetState.email)}" autocomplete="username" hidden>
        ${pwField("password", "new-password", "New password")}
        <button class="btn primary lg" type="submit">Save and sign in</button>
      </form>
    </div>`;
  }
  return `
  <div class="wrap page auth narrow">
    <a class="back" href="#/signin">← Sign in</a>
    <h1>Reset your password</h1>
    ${token ? `<div class="notice-soft">That reset link has expired or was already used. Request a new one.</div>` : ""}
    <form class="card form" id="resetForm" novalidate>
      ${field("Email", `<input name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254" required>`, "We'll email a link that works once, for 30 minutes.", "email")}
      <button class="btn primary lg" type="submit">Send reset link</button>
    </form>
    <div id="resetOut"></div>
  </div>`;
}

window.ROUTES = (parts, params) => ({
  join: () => parts[1] === "merchant" ? pageJoinMerchant() : parts[1] === "adventurer" ? pageJoinAdventurer() : parts[1] === "verify" ? pageVerify() : pageJoin(),
  signin: () => pageSignin(params)
});

/* ---------- behaviour ---------- */
let joinStep = 0, connected = {};
window.afterRender = (parts, params) => {
  if (parts[0] === "join" && (parts[1] === "merchant" || parts[1] === "adventurer") && $("#signupForm")) bindSignup();
  if (parts[0] === "join" && parts[1] === "verify" && $("#codeForm")) bindCode();
  if (parts[0] === "signin") bindSignin();
};

function showStep(form, i) {
  joinStep = i;
  form.querySelectorAll("fieldset[data-step]").forEach(f => { f.hidden = +f.dataset.step !== i; });
  $$("[data-stepdot]").forEach(d => { const n = +d.dataset.stepdot; d.className = n < i ? "done" : n === i ? "now" : ""; if (n === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
  form.querySelector("[data-step-back]")?.toggleAttribute("disabled", i === 0);
  const fs = form.querySelector(`fieldset[data-step="${i}"]`);
  fs.querySelectorAll("[data-step-back]").forEach(b => { b.disabled = i === 0; });
  fs.querySelector("input,select,textarea")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function validateStep(form, i) {
  const kind = form.dataset.kind, f = form.elements, e = {};
  const val = n => String(f[n]?.value || "").trim();
  if (i === 0) {
    if (val("name").length < 2) e.name = "Enter your name.";
    const em = emailNorm(val("email"));
    if (!emailOk(em)) e.email = "Enter an email address like name@example.com.";
    const pp = passwordProblems(f.password.value, { email: em, name: val("name") });
    if (pp.length && !window.socialPrefill) e.password = pp[0];
    if (kind === "adventurer") {
      if (!f.dob.value) e.dob = "Enter your date of birth.";
      else if (age(f.dob.value) < 18) e.dob = "You must be 18 or older to join.";
    }
  }
  if (i === 1 && kind === "merchant") {
    if (val("biz").length < 2) e.biz = "Enter your business name.";
    if (val("city").length < 2) e.city = "Enter a city.";
    if (!/^\d{5}$/.test(val("zip"))) e.zip = "Enter a 5-digit ZIP code.";
    if (val("website") && !/^https?:\/\/[^\s.]+\.[^\s]{2,}/.test(val("website"))) e.website = "Enter a full web address starting with https://";
    if (val("phone") && val("phone").replace(/\D/g, "").length < 10) e.phone = "Enter a 10-digit phone number, or leave it blank.";
    if (f.alcohol.checked && val("licNo") && !/^\d{4,10}$/.test(val("licNo"))) e.licNo = "License numbers are 4–10 digits.";
  }
  if (i === 1 && kind === "adventurer") {
    if (!/^[A-Za-z0-9._]{3,30}$/.test(val("handle"))) e.handle = "Use 3–30 letters, numbers, dots or underscores.";
    else if (FEATURED_CREATORS.some(c => c.handle.toLowerCase() === "@" + val("handle").toLowerCase())) e.handle = "That handle is taken. Try another.";
    if (val("city").length < 2) e.city = "Enter a city.";
    if (!/^\d{5}$/.test(val("zip"))) e.zip = "Enter a 5-digit ZIP code.";
    const n = form.querySelectorAll("[name=niche]:checked").length;
    if (n === 0 && !val("otherNiche")) e.niches = "Pick at least one.";
    if (n > 3) e.niches = "Pick up to 3.";
  }
  if (i === 2 && kind === "merchant") {
    if (!f.authorized.checked) e.authorized = "Confirm you're authorized and 18 or older.";
    if (!f.terms.checked) e.terms = "Agree to the terms to continue.";
  }
  if (i === 3 && kind === "adventurer") {
    if (!f.terms.checked) e.terms = "Agree to the terms to continue.";
    if (!f.disclose.checked) e.disclose = "Sponsored posts must be labelled; please confirm.";
  }
  return setErrors(form, e);
}
function age(dob) { const d = new Date(dob + "T12:00"), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--; return a; }

function simulatedAccount(platform, seedText) {
  let h = 0; for (const ch of seedText + platform) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const followers = [800, 2400, 6500, 14000, 38000][h % 5] + (h % 900);
  return { followers, eng: 30 + (h % 55) };
}
function placementFor(platforms) {
  const best = Object.values(platforms).reduce((b, a) => (a.followers > (b?.followers || 0) ? a : b), null);
  if (!best) return null;
  const any = (min, eng) => Object.values(platforms).some(a => a.followers >= min && a.eng >= eng);
  if (any(10000, 60)) return "journeyman";
  if (any(1000, 40)) return "novice";
  return null;
}
function updatePlacement(form) {
  const out = $("#placementOut");
  if (!form.placement.checked || !Object.keys(connected).length) { out.hidden = true; return; }
  const p = placementFor(connected);
  out.hidden = false;
  out.innerHTML = p ? `<b>Looks like a ${rankById(p).name} placement.</b> It's provisional: after sign-up we also check posting frequency, account age${p === "journeyman" ? " and past sponsored posts" : ""}, and your first 5 quests must be on time with 4★ or better.`
    : `<b>You'll start as a Recruit.</b> Placement needs 1,000+ followers with engagement at the 40th percentile or higher on at least one account. Everyone ranks up the same way from there.`;
}

function bindSignup() {
  const form = $("#signupForm");
  connected = {};
  const sp = window.socialPrefill;
  if (sp) {
    form.elements.name.value = sp.name; form.email.value = sp.email; form.email.readOnly = true;
    form.querySelector('[data-field="password"]').hidden = true;
    form.insertAdjacentHTML("afterbegin", `<p class="notice-soft small">Signing up with ${esc(sp.provider)} (simulated) as <b>${esc(sp.email)}</b>. No password needed; you can add one later in Settings. <button type="button" class="linkbtn" data-cancel-social>Use email and password instead</button></p>`);
    form.querySelector("[data-cancel-social]").addEventListener("click", () => { window.socialPrefill = null; render(true); });
  }
  showStep(form, 0);
  form.addEventListener("click", e => {
    const t = e.target;
    if (t.closest("[data-step-next]")) { if (validateStep(form, joinStep)) showStep(form, joinStep + 1); }
    else if (t.closest("[data-step-back]")) { setErrors(form, {}); showStep(form, Math.max(0, joinStep - 1)); }
    else if (t.closest("[data-connect]")) {
      const k = t.closest("[data-connect]").dataset.connect, li = form.querySelector(`[data-plat="${k}"]`);
      if (connected[k]) { delete connected[k]; li.querySelector(".conn-status").textContent = "Not connected"; li.querySelector(".conn-status").className = "conn-status muted"; t.textContent = "Connect"; }
      else {
        t.disabled = true; t.textContent = "Connecting…";
        setTimeout(() => {
          connected[k] = simulatedAccount(k, form.handle.value || form.email.value);
          li.querySelector(".conn-status").innerHTML = `<span class="pill ok">Verified</span> ${fmt(connected[k].followers)} followers · ${ordinal(connected[k].eng)} percentile`;
          li.querySelector(".conn-status").className = "conn-status";
          t.disabled = false; t.textContent = "Disconnect";
          updatePlacement(form);
        }, 700);
      }
      updatePlacement(form);
    }
  });
  form.addEventListener("change", e => {
    if (e.target.name === "alcohol") form.querySelector(".alcohol-fields").hidden = !e.target.checked;
    if (e.target.name === "placement") updatePlacement(form);
  });
  form.addEventListener("keydown", e => { // Enter moves to the next step instead of submitting early
    if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "checkbox") {
      const next = form.querySelector(`fieldset[data-step="${joinStep}"] [data-step-next]`);
      if (next) { e.preventDefault(); next.click(); }
    }
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!validateStep(form, joinStep)) return;
    const btn = form.querySelector(`fieldset[data-step="${joinStep}"] [type=submit]`);
    btn.disabled = true; btn.textContent = "Creating account…";
    const f = form.elements, kind = form.dataset.kind, email = emailNorm(f.email.value);
    let pw = {};
    const social = window.socialPrefill;
    if (!social) {
      try { pw = await hashPassword(f.password.value); }
      catch (err) { toast("This browser can't create accounts securely here."); btn.disabled = false; return; }
    }
    f.password.value = ""; // don't keep the password in the page
    const id = (kind === "merchant" ? "ub" : "uc") + Date.now().toString(36);
    let profile;
    if (kind === "merchant") {
      profile = { id, name: f.biz.value.trim(), legalName: f.legal.value.trim(), category: f.category.value, city: `${f.city.value.trim()}, ${f.state.value}`, zip: f.zip.value,
        plan: f.plan.value, verified: [], rating: 0, questsPosted: 0, about: f.about.value.trim() || "New on GuildPost.", alcohol: f.alcohol.checked,
        license: f.alcohol.checked ? { type: f.licType.value, number: f.licNo.value.trim() } : null, contact: { name: f.name.value.trim(), role: f.role.value },
        website: f.website.value.trim(), phone: f.phone.value.trim() };
    } else {
      const niches = Array.from(form.querySelectorAll("[name=niche]:checked")).map(x => x.value);
      profile = { id, name: f.name.value.trim(), handle: "@" + f.handle.value.trim(), city: `${f.city.value.trim()}, ${f.state.value}`, zip: f.zip.value,
        age21: age(f.dob.value) >= 21, audience21: 70, idVerified: false, xp: 0, questsDone: 0, onTime: 100, rating: 0, tierCounts: {},
        platforms: clone(connected), niches, otherNiche: f.otherNiche.value.trim(), bio: f.bio.value.trim(),
        placed: f.placement.checked ? placementFor(connected) : null };
      if (!profile.placed) delete profile.placed;
      else { const r = rankById(profile.placed); profile.xp = r.xp; profile.placementCredit = r.quests; } // start level with others at that rank
    }
    const account = { email, type: kind === "merchant" ? "business" : "creator", id, ...pw, profile, created: new Date().toISOString() };
    if (social) { // the provider already verified the email
      window.socialPrefill = null;
      account.emailVerified = true;
      finishAccount(account);
      if (window.mine) { mine(`${account.type}:${account.id}`).google = true; saveSettings(); }
      return;
    }
    pending = { kind, account, code: randomCode(), expires: Date.now() + 10 * 60e3, tries: 0, sentAt: Date.now(), exists: emailTaken(email) };
    location.hash = "#/join/verify";
  });
}

function bindCode() {
  const form = $("#codeForm");
  form.code.focus();
  form.addEventListener("submit", e => {
    e.preventDefault();
    const v = form.code.value.trim(), err = m => setErrors(form, { code: m });
    if (pending.exists) return err("This email already has an account. Sign in instead.");
    if (Date.now() > pending.expires) return err("That code has expired. Send a new one.");
    if (pending.tries >= 5) return err("Too many tries. Send a new code.");
    pending.tries++;
    if (!/^\d{6}$/.test(v)) return err("Enter the 6 digits from the email.");
    if (v !== pending.code) return err(`That code doesn't match. ${5 - pending.tries} tries left.`);
    const a = pending.account; a.emailVerified = true;
    pending = null;
    finishAccount(a);
  });
  document.querySelector("[data-resend]").addEventListener("click", () => {
    const wait = 30 - Math.floor((Date.now() - pending.sentAt) / 1000);
    if (wait > 0) { toast(`You can send a new code in ${wait} seconds`); return; }
    Object.assign(pending, { code: randomCode(), expires: Date.now() + 10 * 60e3, tries: 0, sentAt: Date.now() });
    render(true); toast("New code sent");
  });
}

function finishAccount(a) {
    accounts.push(a); saveAccounts();
    if (a.type === "business") BUSINESSES.push(a.profile); else FEATURED_CREATORS.push(a.profile);
    switchView(`${a.type}:${a.id}`, true, consent === "all");
    toast(a.type === "business" ? "Welcome to GuildPost! Next: verify your business." : `Welcome, ${rankById(a.profile.placed || "recruit").name}! Next: verify your ID.`);
    location.hash = a.type === "business" ? `#/business/${a.id}` : `#/creator/${a.id}`;
    if (consent !== "all") setTimeout(() => toast("Storage is limited, so this demo account disappears when you close the tab."), 3000);
}

function bindSignin() {
  // show/hide password buttons are handled globally below
  const form = $("#signinForm");
  if (form) {
    form.email.focus({ preventScroll: true });
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const email = emailNorm(form.email.value), pw = form.password.value;
      const errs = {};
      if (!emailOk(email)) errs.email = "Enter your email address.";
      if (!pw) errs.password = "Enter your password.";
      if (!setErrors(form, errs)) return;
      const now = Date.now();
      fails[email] = (fails[email] || []).filter(t => now - t < LOCK_MIN * 60e3);
      if (fails[email].length >= MAX_FAILS) {
        const mins = Math.ceil((LOCK_MIN * 60e3 - (now - fails[email][0])) / 60e3);
        return setErrors(form, { password: `Too many attempts. Try again in ${mins} minute${mins > 1 ? "s" : ""}, or reset your password.` });
      }
      const btn = form.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Signing in…";
      let who = null;
      const acct = accounts.find(a => a.email === email);
      if (acct && acct.hash) { const h = await hashPassword(pw, acct.salt); if (sameHash(h.hash, acct.hash)) who = `${acct.type}:${acct.id}`; }
      else if (acct) await hashPassword(pw); // Google-only account: no password to match
      else {
        await hashPassword(pw); // same work either way, so timing doesn't reveal whether the account exists
        if (DEMO_LOGINS[email] && pw === DEMO_PASSWORD) who = DEMO_LOGINS[email];
      }
      btn.disabled = false; btn.textContent = "Sign in";
      form.password.value = "";
      if (!who) {
        fails[email].push(now);
        return setErrors(form, { password: "That email and password don't match. Check both and try again." });
      }
      delete fails[email];
      if (window.needsMfa && needsMfa(who)) return startMfa(who, form.keep.checked, params().get("next"));
      finishSignIn(who, form.keep.checked, params().get("next"));
    });
  }
  const rf = $("#resetForm");
  if (rf) rf.addEventListener("submit", e => {
    e.preventDefault();
    const email = emailNorm(rf.email.value);
    if (!emailOk(email)) return setErrors(rf, { email: "Enter your email address." });
    const own = accounts.find(a => a.email === email), demo = DEMO_LOGINS[email];
    resetState = own ? { email, token: b64(crypto.getRandomValues(new Uint8Array(18))).replace(/[+/=]/g, ""), expires: Date.now() + 30 * 60e3 } : null;
    $("#resetOut").innerHTML = `<div class="card"><p>If an account uses <b>${esc(email)}</b>, we've sent a reset link. It may take a minute.</p>
      <div class="demo-inbox"><b>Demo inbox</b>${own ? `<p>Reset link: <a href="#/signin?reset=1&token=${resetState.token}">Choose a new password</a></p>` : demo ? `<p>Sample accounts share the demo password <code>${DEMO_PASSWORD}</code> and can't be reset.</p>` : `<p>No account uses this email, so nothing is sent. The page above says the same thing either way, so it can't be used to find out who has an account.</p>`}</div></div>`;
  });
  const np = $("#newPwForm");
  if (np) np.addEventListener("submit", async e => {
    e.preventDefault();
    const pp = passwordProblems(np.password.value, { email: resetState.email });
    if (!setErrors(np, pp.length ? { password: pp[0] } : {})) return;
    const acct = accounts.find(a => a.email === resetState.email);
    Object.assign(acct, await hashPassword(np.password.value));
    saveAccounts(); resetState = null; np.password.value = "";
    switchView(`${acct.type}:${acct.id}`, true, false);
    toast("Password changed. You're signed in."); location.hash = acct.type === "business" ? `#/business/${acct.id}` : "#/board";
  });
  $$("[data-fill]").forEach(b => b.addEventListener("click", () => { const f = $("#signinForm"); f.email.value = b.dataset.fill; f.password.value = DEMO_PASSWORD; f.password.focus(); }));
  $$("[data-social]").forEach(b => b.addEventListener("click", () => b.dataset.social === "Google" ? openSocial("Google") : toast("Sign in with Apple arrives in the test app")));
}
const params = () => new URLSearchParams(location.hash.split("?")[1] || "");

/* Error-summary links move focus to the field (and don't change the page). */
document.addEventListener("click", e => {
  const a = e.target.closest("[data-focus]");
  if (!a) return;
  e.preventDefault();
  const k = a.dataset.focus;
  document.querySelector(`[data-field="${k}"] input:not([type=hidden]), [data-field="${k}"] select, [data-field="${k}"] textarea`)?.focus();
});

/* Show/hide password and live strength meter, anywhere on the page. */
document.addEventListener("click", e => {
  const t = e.target.closest(".pw-toggle");
  if (!t) return;
  const input = document.getElementById(t.getAttribute("aria-controls")), show = input.type === "password";
  input.type = show ? "text" : "password";
  t.textContent = show ? "Hide" : "Show";
  t.setAttribute("aria-pressed", show);
  t.setAttribute("aria-label", show ? "Hide password" : "Show password");
});
document.addEventListener("input", e => {
  if (e.target.autocomplete !== "new-password") return;
  const m = document.getElementById(e.target.id.replace("In", "Meter"));
  if (!m) return;
  const s = strength(e.target.value);
  m.dataset.level = s.level;
  m.querySelector("b").textContent = s.label ? `${s.label} · ${e.target.value.length} characters` : "";
});
