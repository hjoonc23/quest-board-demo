# Automatic checks

`.github/workflows/qa.yml` runs `check.js` on every pull request. It is free: GitHub Actions costs nothing on a public repository.

What it checks, on 22 pages as a guest, a business and a creator, at phone (390px) and desktop (1440px) sizes, in light and dark themes:

- Accessibility with axe-core (WCAG 2.1 AA)
- The HTML the page actually renders (duplicate ids, unlabeled controls, invalid nesting, etc.)
- JavaScript errors in the console
- That every `?v=` in `index.html` carries the same version

It runs the same check on `main` first, so only problems the pull request **adds** fail it. Problems already on `main` are listed under "Already on main" and don't block. A comment on the pull request shows the result, and full-page screenshots are in the run's **qa-results** download.

Run it yourself:

```
cd .github/qa && npm install && npx playwright install chromium && cd ../..
NODE_PATH=.github/qa/node_modules node .github/qa/check.js
```

To add a page, add its route to `pages` near the top of `check.js`.
