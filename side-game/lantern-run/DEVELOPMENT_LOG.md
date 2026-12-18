# Lantern Run development log

## 23 November 2026 — Hint cost clarity

- **Branch:** `feature/lantern-hint-cost-clarity`, merged into `sidegame/lantern-run` as `729d7357b1bdf58781858b58f96cabfe22d77945`.
- **Problem:** The button said “Hint · free” even though using a hint reduces the final score by 100 points. The hint did not consume lantern light, but “free” concealed a real scoring cost.
- **Change:** The button now reads “Hint · −100 score”, exposes the cost in its accessible label, and the opening instructions explain the trade-off. README wording now distinguishes lantern cost from score cost.
- **Regression:** The existing fake-DOM interaction test now asserts that the cost is visible in the actual HTML before a hint is requested. Existing scoring assertions continue to verify the 100-point difference.
- **Validation:** PR workflow run `45148628150` and post-merge branch run `45148797050` passed syntax, deterministic state, progress storage, UI contract, storage fallback and fake-DOM interaction checks. No real browser or mobile-device test is claimed.
- **Next:** Keep the three deterministic layouts, storage fallback and scoring unchanged; prioritize actual browser smoke testing before adding mechanics.

## 24 November 2026 — Real Chromium validation

- **Branch:** `sidegame/lantern-run-browser-validation`, targeting `sidegame/lantern-run`.
- **Problem:** The game had deterministic state and simulated-DOM interaction coverage, but no actual browser run. This left keyboard dispatch, real localStorage, reload persistence and narrow viewport layout unverified.
- **Change:** Added a dependency-free-at-runtime Playwright smoke script and a dedicated CI step that installs Playwright/Chromium only on the GitHub Actions runner. The script serves the game with Node's built-in HTTP server and exercises keyboard movement, blocked movement, hints, all three routes, trap retry, scores, localStorage persistence after reload, 320px layout and a throwing localStorage getter. The main panel now uses border-box sizing to avoid narrow-screen overflow.
- **Scope:** No gameplay rules or scoring changed. No production dependency or package manifest was added.
- **Validation:** The deterministic state, storage, UI-contract and fake-DOM checks passed, and real Chromium workflow runs `45355410493` (push) and `45355420320` (PR) passed. The browser run exercised keyboard and blocked movement, hints, all three escape routes, a trap-and-retry, score persistence across reload, the 320px layout, and the throwing-localStorage fallback. The first browser run exposed an incorrect test assumption about the second ruin's trap coordinate; the test was corrected to take two right moves. The game rules did not need changing.
- **Next:** Merge this isolated test-infrastructure PR after the final documentation update's checks pass. Keep further mechanics deferred until browser failures are fixed.

## 24 November 2026 — Touch-emulated browser coverage

- **Branch:** `test/lantern-run-touch-smoke`, based on the current isolated `sidegame/lantern-run` branch.
- **Change:** Extended the real Chromium smoke test with a mobile-emulated context (`isMobile`, `hasTouch`, 320×720 viewport). It verifies that the browser exposes touch input, movement/hint/restart controls respond to actual Playwright taps, the hint penalty remains visible, the narrow layout has no horizontal overflow, and no uncaught page errors occur.
- **Scope:** Test-only; no game rules, scoring, production runtime dependencies or Iron Crown campaign files changed.
- **Validation:** Post-merge side-game workflow `45358492276` passed all six deterministic/UI test stages, Playwright/Chromium installation, and the real-browser smoke script including the new mobile-emulated touch path. The run verified touch input availability, tap movement, tap hint, visible score penalty, 320×720 no-overflow layout, tap restart and no uncaught page errors. This is Chromium device emulation, not a physical Android-device test.
- **Next:** Keep mechanics frozen; use the CI result to validate the tap path, then arrange physical-device testing separately when a device is available.

## 25 November 2026 — keyboard-focusable board

- **Branch:** `sidegame/lantern-run-keyboard-focus-2026-11-25`, targeting `sidegame/lantern-run`.
- **Problem:** Arrow keys worked when the document body received key events, but the board itself was not keyboard-focusable. Keyboard users had no explicit focus target or visible board focus indicator.
- **Change:** The grid now has `tabindex="0"`, an explicit accessible label, `aria-keyshortcuts` for all four arrow directions, a live-status description and a visible `:focus-visible` outline. README controls now explain how to focus the board.
- **Validation added:** UI contract checks assert focusability, shortcut metadata and focus styling. Real Chromium smoke test focuses the board and verifies blocked and successful arrow-key movement while the board owns focus.
- **Scope:** No puzzle layout, move rules, light budget, hint scoring or personal-record format changed. No runtime dependency added.
- **Physical-device limit:** This remains browser validation; no physical Android device was available.

## 25 November 2026 — keyboard-focus improvement merged

- **PR #54** merged into `sidegame/lantern-run` with squash commit `fd30962fd242c1c22ec612f0b56af5d0b3ed0049`.
- The real Chromium smoke test now focuses the board itself before checking blocked and successful arrow-key movement.
- UI contract, state, progress, storage-fallback and interaction checks passed. PR/push workflows `45575598204` and `45575611730` passed the updated Chromium suite.
- No puzzle rules, level layouts, score formula or persistence schema changed. Physical Android-device testing remains outstanding.

## 26 November 2026 — fourth deterministic ruin

- **Branch:** `sidegame/lantern-run-fourth-ruin-2026-11-26`, based on `sidegame/lantern-run` at `eb3400f4c365d76786571431f531ebcc7a55af0d`.
- **Change:** Added Gilded Observatory as a fourth 5×5 ruin with a fixed hazard layout and an eight-move safe route. Existing movement, hint search, scoring and retry rules are unchanged.
- **Compatibility:** The progress store remains schema v1 and accepts older three-entry score arrays, extending them with an empty fourth slot rather than discarding existing records. Four independent best scores are persisted.
- **Validation added:** State tests cover the new layout and route; progress tests cover four independent scores and legacy three-entry migration. Browser smoke coverage exercises all four routes and completion/replay.
- **Validation:** PR #71's real Chromium completion/replay workflow `46247063589` passed on the isolated branch; PR workflow `46246989861` and feature push workflow `46246893386` passed the corresponding state, progress, UI, storage-fallback, fake-DOM and Chromium checks.
- **Not tested:** Physical Android hardware remains unavailable; touch emulation is not a device test.
- **Next:** Keep the four-ruin mechanics frozen; perform physical Android touch/keyboard checks when a device is available, and fix only observed defects.

## 1 December 2026 — wraparound wording correction

- Corrected the README interaction-test description from a three-level wraparound to the implemented four-level fourth-to-first wraparound.
- Documentation only; no runtime or progress-state changes.

## 2 December 2026 — semantic board rows

- **Branch:** `sidegame/lantern-grid-row-semantics-2026-12-02`, targeting the isolated `sidegame/lantern-run` branch.
- **Finding:** The board declared `role="grid"` but rendered 25 direct `gridcell` children. ARIA grid structure requires row containers between the grid and its cells.
- **Change:** Render five `role="row"` containers, each with five `role="gridcell"` children. Rows expose one-based `aria-rowindex`; cells expose one-based `aria-colindex`. CSS preserves the 5×5 visual board, selectors, movement rules and touch targets.
- **Regression coverage:** Fake-DOM, UI-contract and real Chromium tests verify the row hierarchy and indexes while exercising keyboard, touch, scoring, persistence, completion and replay.
- **Validation:** Exact PR-head workflow `46846460361` and post-merge isolated-branch workflow `46846839088` passed. No physical Android test is claimed.

## 4 December 2026 — baseline re-audit

- Re-read the isolated game tree, HTML interaction layer, deterministic state module, progress persistence module and prior log.
- Four-ruin route, adjacent-tile tap movement, hint score penalty, personal/expedition records, completion/replay and semantic grid rows remain the baseline.
- Progress persistence remains version 1 with a four-entry best-score array and guarded localStorage fallback.
- No code change; no checkout-backed runner was available then. Physical Android and real screen-reader testing remained outstanding.

## 17 December 2026 — fail-closed movement guards

- **Branch:** `sidegame/lantern-run-state-guards-2026-12-17`, based on isolated `sidegame/lantern-run` at `c027c7899b556991633e6af71ebc86bda736252f`.
- **Finding:** Movement rejected non-finite light and invalid directions, but accepted non-ended states with zero/negative light and out-of-board coordinates.
- **Change:** Movement now returns the original state unchanged for exhausted light or invalid coordinates.
- **Regression coverage:** Zero light, negative light and out-of-board positions reject movement by object identity.
- **Validation:** Commit `00f0371b3013673c3e49b01ddb827812bb5cffcf` passed the post-merge Lantern Run workflow `50014304224`. This run executed the automated CI suite, including the configured Chromium smoke stage; it was not a physical-device test.
- **Next:** Extend hint coverage to the fourth ruin; preserve layouts, scoring and progress schema.

## 18 December 2026 — fourth-ruin hint regression

- **Branch:** `test/lantern-fourth-ruin-hints-2026-12-18`, based on `sidegame/lantern-run` at `00f0371b3013673c3e49b01ddb827812bb5cffcf`.
- **Finding:** Deterministic route tests covered all four ruins, but the hint-safety loop only exercised levels 0–2. The fourth ruin had no direct regression asserting that its first hint is safe.
- **Change:** Extend the same existing hint contract loop to all four level indexes. Assert each hint is a valid direction, the hinted move is non-terminal, and hint calculation does not mutate the original run or consume lantern light.
- **Scope:** Test and log only. No gameplay rules, route, score formula, progress schema, or runtime dependency changed.
- **Validation:** Pending PR CI; no local Node or browser execution claimed. Physical Android and real screen-reader testing remain outstanding.
- **Next:** Merge only after the deterministic and Chromium workflow succeeds; then keep mechanics frozen pending device feedback.
