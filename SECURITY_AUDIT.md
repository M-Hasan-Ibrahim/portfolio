# Security audit

Audit date: 25 December 2026. Audited commit: `d495ac1`.

This is a summary of the changes made in the repository. No critical problem or leaked secret was found. Hosting settings are outside the scope of this file. No audit can guarantee that a site has no vulnerabilities.

## Architecture

A static React 19 single-page app built with Vite 7. PDF.js draws the CV in the browser. GitHub Actions builds the site and publishes it to GitHub Pages. There is no backend, API, database, login, cookie, form or environment variable, so checks for access control, CSRF, SQL injection, SSRF, sessions and API limits do not apply.

## Findings addressed

| # | Finding | Severity | Before | Fix | After | Verified |
|---|---|---|---|---|---|---|
| 1 | No Content-Security-Policy | Medium | Injected test scripts ran | Strict policy added at build time | All five injection attempts blocked | Yes, 3 browser engines |
| 2 | Workflow token broader than needed | Medium | Every job had deploy rights | Only the deploy job has them, and it runs no npm code | No medium or high zizmor findings | Static check |
| 3 | PDF.js 6.1.200, CVE-2026-16633 | Low here (advisory: High) | Affected version shipped | Updated to 6.5.438 | 0 advisories | Yes |
| 4 | Outdated build tools | Low here (advisories: up to Critical) | 15 advisories in 7 packages | Updated within the same major versions | 0 advisories | Yes |
| 5 | GitHub Actions used movable tags | Low | 5 unpinned | Pinned to commit hashes | 0 unpinned | Static check |
| 6 | No check on what gets published | Low | Any file in `public/` was published | Allowlist check before each deploy | Unexpected files fail the build | Yes |
| 7 | CV preview showed raw library errors | Informational | Technical message | Plain message | Generic message | Yes |
| 8 | `/404` answers HTTP 200, as GitHub Pages always does | Informational | Indexable copy of the home page | `noindex` on that copy | Not indexed as a duplicate | Yes |
| 9 | No automated tests or security checks | Informational | None | Tests, scanners and Dependabot | Run before each deploy | Yes |

Findings 3 and 4 had little practical effect. The site opens only its own CV and draws it to a canvas, and the build tools never reach visitors.

No way to inject code was found in the original site, because React escapes all text. The policy limits the damage if one appears later.

## Changes

| File | Purpose |
|---|---|
| `security/csp.js` | The policy. Add an origin here before using any external resource. |
| `security/vite-plugin-pages.js`, `vite.config.js` | Adds the policy to the production build and writes `404.html` and `.nojekyll`. Dev mode is unchanged. |
| `security/check-artifact.js` | Refuses to publish unexpected file types. |
| `.github/workflows/`, `.github/dependabot.yml` | Least privilege, pinned actions, tests and scanners before each deploy, weekly updates. |
| `package.json`, `package-lock.json` | Security updates, scripts and test tools. |
| `src/components/CvViewer.jsx` | Generic error message. |
| `src/pages/Content.jsx` | Removed one unused import. |
| `eslint.config.js`, `playwright.config.js`, `tests/` | Linting and tests. |

## Test results

| Check | Original build | New build |
|---|---|---|
| Unit tests | none existed | 10 passed, 0 failed, 0 skipped |
| Integration tests | 2 failed | 12 passed, 0 failed, 0 skipped |
| End-to-end: Chromium desktop and mobile, Firefox, mobile WebKit | 4 failed (Chromium only) | 76 passed, 0 failed, 0 skipped |
| npm audit | 8 packages | 0 |
| OSV-Scanner | 16 advisories | 0 |
| Gitleaks | 0 | 0 |
| Semgrep | 5 | 0 |
| zizmor (medium and above) | 8 | 0 |

The failures on the original build are findings 1, 7 and 8. Screenshots of every page on desktop and mobile matched the original.

## Run the checks

```bash
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run lint
npm run build
npm run check:artifact
npm test
npm run audit:shipped     # code sent to visitors
npm run audit:all         # build tools too
```

The scanner commands and versions are in `.github/workflows/ci.yml`.

## Deploy and roll back

A pull request runs every check without deploying. Merging to `main` deploys if they pass. To roll back, run `git revert` on the merge and push, or re-run an earlier deployment from the Actions tab.
