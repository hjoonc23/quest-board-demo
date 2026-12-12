// Automatic QA for the demo: opens every main page as a guest, a business and a
// creator, at phone (390px) and desktop (1440px) sizes, in light and dark themes.
// For each page it saves a screenshot, runs axe-core (WCAG 2.1 AA), validates the
// rendered HTML, and records JavaScript errors. Writes report.md and exits 1 if
// a problem is new. Run from the repo root: node .github/qa/check.js
//
// With --baseline <report.json> (a report from the main branch), only problems that
// are not already on main fail the check; older ones are listed but don't block.
const { chromium } = require('playwright');
const { HtmlValidate } = require('html-validate');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'qa-results');
const SHOTS = path.join(OUT, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const roles = {
  guest: { type: 'guest', id: '' },
  business: { type: 'business', id: 'b1' },
  creator: { type: 'creator', id: 'c1' },
  unverified: { type: 'creator', id: 'c4' }, // ID not verified: quests show without pay or brief
};
const pages = {
  guest: ['', 'board', 'quest/q1', 'directory', 'signin', 'join', 'dashboard', 'reports'],
  business: ['board', 'quest/q1', 'plan', 'business/b1', 'business/b2', 'quest/q2', 'directory', 'directory/businesses', 'creator/c1', 'settings', 'settings/privacy', 'settings/display', 'favorites', 'dashboard', 'reports'],
  creator: ['board', 'quest/q1', 'quest/q2', 'quest/q8', 'creator/c1', 'directory', 'directory/businesses', 'guide', 'settings', 'settings/privacy', 'workroom/q1/c1', 'dashboard', 'reports'],
  unverified: ['board', 'quest/q1', 'creator/c4'],
};
const sizes = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } };
const themes = ['light', 'dark'];

// Rules for the rendered page. Style-only rules are off; the rest catch real mistakes
// such as duplicate ids, unlabeled controls and invalid nesting.
const validator = new HtmlValidate({
  extends: ['html-validate:recommended'],
  rules: {
    'no-inline-style': 'off', 'attribute-boolean-style': 'off', 'void-style': 'off',
    'no-trailing-whitespace': 'off', 'long-title': 'off', 'no-implicit-close': 'off',
    'attribute-empty-style': 'off', 'require-sri': 'off', 'no-redundant-role': 'off',
    'doctype-style': 'off', 'prefer-native-element': 'off', 'wcag/h32': 'off',
    'no-implicit-input-type': 'off',
    // A group of checkboxes sharing one name is standard HTML (the form sends every ticked value).
    // Other duplicate names are still errors.
    'form-dup-name': ['error', { shared: ['radio', 'checkbox', 'button', 'reset', 'submit'] }],
  },
});

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, () => resolve(server));
  });
}

// Every ?v= on index.html should match, so browsers never mix old and new files.
function versionCheck() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const found = [...html.matchAll(/\?v=([\w.]+)/g)].map(m => m[1]);
  const unique = [...new Set(found)];
  return { ok: unique.length <= 1, unique };
}

(async () => {
  const server = await serve();
  const BASE = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const axeFails = [];   // { page, id, impact, help, n, targets }
  const htmlFails = [];  // { page, rule, message, n }
  const jsErrors = [];   // { page, message }
  let pageCount = 0;

  for (const [size, viewport] of Object.entries(sizes)) {
    for (const theme of themes) {
      for (const [role, viewAs] of Object.entries(roles)) {
        const phone = size === 'phone';
        const ctx = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
        // "necessary" consent keeps the chosen role (consent "all" resets it).
        await ctx.addInitScript(([va, th]) => {
          if (!sessionStorage.getItem('__qa')) {
            localStorage.clear();
            localStorage.setItem('qb_consent', 'necessary');
            localStorage.setItem('qb_viewas', JSON.stringify(va));
            localStorage.setItem('qb_display', JSON.stringify({ theme: th }));
            sessionStorage.setItem('__qa', '1');
          }
        }, [viewAs, theme]);
        const page = await ctx.newPage();
        let current = '';
        page.on('pageerror', e => jsErrors.push({ page: current, message: e.message }));
        page.on('console', m => { if (m.type() === 'error') jsErrors.push({ page: current, message: m.text() }); });

        for (const route of pages[role]) {
          current = `${size} ${theme} ${role} #/${route}`;
          const name = `${size}-${theme}-${role}-${(route || 'home').replace(/\//g, '_')}`;
          await page.goto(BASE + '#/' + route);
          await page.waitForTimeout(400);
          pageCount++;
          // Screenshots once per page and size (light theme, plus dark on phone).
          if (theme === 'light' || phone) {
            await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
          }
          await page.addScriptTag({ content: AXE });
          const violations = await page.evaluate(async () => {
            const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
            return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, targets: v.nodes.slice(0, 3).map(x => x.target.join(' ')) }));
          });
          violations.forEach(v => axeFails.push({ page: current, ...v }));
          // Validate the rendered page, minus the axe script we injected.
          const html = await page.evaluate(() => {
            document.querySelectorAll('script:not([src])').forEach(s => { if (s.textContent.includes('axe')) s.remove(); });
            return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
          });
          const report = await validator.validateString(html);
          const byRule = {};
          for (const r of report.results) for (const m of r.messages) {
            if (m.severity !== 2) continue;
            const k = m.ruleId + '|' + m.message;
            byRule[k] = (byRule[k] || 0) + 1;
          }
          for (const [k, n] of Object.entries(byRule)) {
            const [rule, message] = k.split('|');
            htmlFails.push({ page: current, rule, message, n });
          }
        }
        await ctx.close();
      }
    }
  }
  await browser.close();
  server.close();

  const ver = versionCheck();

  // Group identical problems across pages, so one bug shows once with its page count.
  const problems = {};
  const add = (kind, key, text, where) => {
    const id = kind + '|' + key;
    problems[id] = problems[id] || { id, kind, text, pages: [] };
    if (!problems[id].pages.includes(where)) problems[id].pages.push(where);
  };
  axeFails.forEach(r => add('Accessibility', `${r.id}|${r.targets.join(',')}`, `**${r.impact}** ${r.help} (\`${r.id}\`) at \`${r.targets.join('`, `')}\``, r.page));
  htmlFails.forEach(r => add('HTML', `${r.rule}|${r.message}`, `\`${r.rule}\`: ${r.message}`, r.page));
  jsErrors.forEach(r => add('JavaScript error', r.message, r.message, r.page));
  if (!ver.ok) add('Version', 'mixed', `index.html mixes ?v= versions: ${ver.unique.join(', ')}`, 'index.html');
  const list = Object.values(problems);

  const bi = process.argv.indexOf('--baseline');
  let known = null;
  if (bi > 0 && fs.existsSync(process.argv[bi + 1])) {
    known = new Set(JSON.parse(fs.readFileSync(process.argv[bi + 1], 'utf8')).problems.map(p => p.id));
  }
  const fresh = known ? list.filter(p => !known.has(p.id)) : list;
  const old = known ? list.filter(p => known.has(p.id)) : [];
  const fixed = known ? [...known].filter(id => !problems[id]).length : 0;
  const pass = fresh.length === 0;

  const lines = [];
  lines.push(`## ${pass ? '✅' : '❌'} Demo QA: ${pass ? 'no new problems' : `${fresh.length} new problem${fresh.length === 1 ? '' : 's'}`}`);
  lines.push('', `Checked ${pageCount} page views: guest, business and creator; phone 390px and desktop 1440px; light and dark. Checks: accessibility (axe-core, WCAG 2.1 AA), rendered HTML validity, JavaScript errors, matching ?v= versions.`);
  if (known) lines.push('', `Compared with main: ${fresh.length} new, ${old.length} already on main, ${fixed} fixed by this change.`);
  lines.push('', 'Full-page screenshots are in this run\'s **qa-results** download (Actions tab > this run > Artifacts).');
  const section = (title, rows) => {
    if (!rows.length) return;
    lines.push('', `### ${title}`, '');
    rows.slice(0, 30).forEach(p => lines.push(`- ${p.kind}: ${p.text} (${p.pages.length} page view${p.pages.length === 1 ? '' : 's'}, e.g. ${p.pages[0]})`));
    if (rows.length > 30) lines.push(`- …and ${rows.length - 30} more in report.json`);
  };
  section(known ? 'New in this change (blocking)' : 'Problems', fresh);
  if (old.length) {
    lines.push('', '<details><summary>Already on main, not blocking (' + old.length + ')</summary>');
    section('Already on main', old);
    lines.push('', '</details>');
  }

  fs.writeFileSync(path.join(OUT, 'report.md'), lines.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ problems: list }, null, 1));
  console.log(lines.join('\n'));
  process.exit(pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
