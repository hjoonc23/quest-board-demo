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

# On-demand Claude review

`.github/workflows/claude-review.yml` runs Claude only when you ask, using your Claude plan (no API billing):

- Add the label **claude-review** to a pull request: Claude runs the code-review skill and comments on the changed lines. To run it again, remove and re-add the label.
- Or comment **@claude** with a request, such as `@claude /security-review` or `@claude check the quest page on phones`.

Only the repository owner can trigger it. One-time setup:

1. On a computer with Claude Code, run `claude setup-token` and copy the token it prints. Don't paste it anywhere else.
2. In this repo on GitHub: Settings > Secrets and variables > Actions > New repository secret. Name: `CLAUDE_CODE_OAUTH_TOKEN`. Value: the token.
3. Install the Claude GitHub app on this repo: https://github.com/apps/claude
4. Create a label named `claude-review` (Issues > Labels > New label).

The "@claude" comment trigger works only once this workflow is on `main`.
