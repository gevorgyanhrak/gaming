---
name: live-checks
description: How to check game-platform in a real browser — the Playwright mobile QA suite, headless Chrome over CDP, rendering a board without the Docker stack, and their pitfalls. Use when running e2e tests, taking screenshots or verifying a change live.
---

# Live checks
- Mobile QA suite: `apps/web/e2e` (Playwright, `playwright.config.ts`; signs in as player1 in `global-setup.ts`).
  `PW_CHROMIUM=<cached chrome-headless-shell> E2E_ITERATION=N npx playwright test` — routes at 320…1440, every game vs AI
  (moves from the server's `legal_actions`), every house slot, admin (`E2E_ADMIN_EMAIL/PASSWORD`). Findings go to
  `e2e/results/findings-N.jsonl`, screenshots to `e2e/screenshots/iteration-N/` (both git-ignored).
  It has its own `tsconfig.e2e.json` (referenced from `tsconfig.json`) and Vitest excludes `e2e/**`.
  Gotchas: popups (level-up, daily bonus) open a moment after load — `calm()` presses Escape on the dialog itself
  (a focused slot iframe swallows page keys); a test that drives a board sends only `legal_actions` (ranges get
  `amount`, a pool shot `angle`/`power`, Blot needs 4 seats); `gh` isn't installed — CI status via
  `curl https://api.github.com/repos/gevorgyanhrak/gaming/actions/runs`.
  The suite spends player1's Fishkas (slot spins, buy-ins): a `create … table: insufficient_fishkas` failure means
  top up the dev account (free refill, or an audited `FishkaWallets::adjust` by a dev admin) — not an app bug.
- To look at a board without the Docker stack: a temporary (uncommitted) Vite page rendering the board
  with `roomStateFixture`, screenshotted with Playwright's cached `chrome-headless-shell` — delete it after.
- Live checks: Playwright's cached `chrome-headless-shell` with `--remote-debugging-port=9333` and a tiny CDP driver
  (Node's global WebSocket: Page.navigate, Runtime.evaluate, Page.captureScreenshot); log in via fetch to
  `/sanctum/csrf-cookie` + `/api/v1/auth/login` with the XSRF header. Read dialogs after a wait (React renders later).
- Local web tests time out at random when the Mac is loaded (Chrome/Docker, load > 20): run `npx vitest run --maxWorkers=2`.
