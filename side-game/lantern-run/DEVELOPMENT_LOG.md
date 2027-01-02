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
- **Validation added:** State tests cover the new layout and route; progress tests cover three-to-four record expansion; fake-DOM and Chromium smoke tests complete all four ruins and verify wraparound.
- **Not yet verified:** Physical Android hardware and offline service-worker behaviour.
- **Next:** Keep mechanics stable; use the expanded browser suite to catch route, score and persistence regressions before adding further content.


## 27 November 2026 — visible ruin identity

- **Branch:** `sidegame/lantern-run-level-names-2026-11-27`, based on the current isolated `sidegame/lantern-run` branch.
- **Problem:** The fourth ruin was playable, but the interface identified progress only as “Ruin 1–4”; its distinct name and the other ruin identities were not visible during play. The README also retained one stale reference to three routes.
- **Change:** Added a visible current-ruin heading sourced from `LanternRunState.levelName`. It changes only when progression changes the selected level, so normal movement does not repeatedly update the heading. Updated the README to describe all four named ruins and four-route coverage.
- **Regression:** UI contract, fake-DOM interaction and real Chromium progression tests assert the correct heading at start, after each successful escape, on retry, and after the fourth-to-first wraparound.
- **Scope:** No map layouts, movement rules, hint costs, scoring, progress schema or runtime dependencies changed.
- **Validation:** Pending this branch's CI workflow; no physical Android-device test is claimed.
- **Next:** Keep the four layouts stable and address only defects demonstrated by the automated browser suite or later physical-device testing.


## 28 November 2026 — direct adjacent-tile movement

- **Branch:** `sidegame/lantern-run-tap-to-move-2026-11-28`, based on the isolated `sidegame/lantern-run` branch.
- **Problem:** Mobile players could move only through the directional buttons. The board itself was not a direct touch target even though its 5×5 cells are the primary play surface.
- **Change:** Each rendered cell now exposes stable coordinates and accepts a tap only when it is orthogonally adjacent to the player. A valid tap delegates to the existing `move` function and deterministic state module. A non-adjacent tap announces the rule without spending a move or lantern light. Cell hit targets use manipulation touch handling.
- **Regression:** Fake-DOM interaction tests cover rejected non-adjacent taps, one-cell movement, light consumption and restart. Real Chromium touch emulation taps both an invalid distant cell and a valid adjacent cell, then verifies the existing directional-button path still works.
- **Scope:** No level layouts, hazards, movement rules, hint cost, scoring, progress schema or runtime dependencies changed.
- **Validation:** PR #63's final PR-head workflow `46124831434` passed JavaScript syntax, deterministic state, progress, UI contract, storage fallback, fake-DOM interaction and real Chromium touch-emulation tests. Push workflow `46124828859` passed the same suite on the final feature head. Post-merge validation is tracked separately on `sidegame/lantern-run`. This is touch-emulated Chromium, not a physical Android-device test.
- **Merge:** PR #63 merged into `sidegame/lantern-run` as `39872aa0956438c47ee8302d800dbd3e960fe602`.
- **Next:** Keep all four layouts stable and use physical-device testing when hardware is available; fix only observed usability defects.


## 29 November 2026 — combined expedition record

- **Branch:** sidegame/lantern-run-expedition-records-2026-11-29, based on the isolated sidegame/lantern-run branch.
- **Problem:** the HUD showed only the current ruin's best score. Players completing the four-ruin sequence had no compact view of overall progress.
- **Change:** add an accessible expedition summary showing how many of the four ruins have saved best scores and the sum of those independent bests. The UI derives it from the existing progress API after each render; no second storage key, progress-schema change, new mechanic or runtime dependency is added.
- **Compatibility:** existing version-1 progress records, including older three-entry records that expand to four, remain unchanged. The summary also works with the in-memory fallback when browser storage is unavailable.
- **Regression:** fake-DOM tests verify the empty state and 1/4 through 4/4 totals, including a hinted first clear. Chromium tests verify the summary after each ruin, after reload and with storage blocked.
- **Validation:** PR workflow 46245056695 and final feature push workflow 46244992299 passed state, progress storage, UI contract, storage fallback, fake-DOM interaction and real Chromium smoke checks. Chromium verified all four summary totals, reconstruction after reload and session-only records when storage is blocked. No physical Android-device test is claimed.
- **Merge:** PR #67 merged into sidegame/lantern-run as f48dfa0ff475f1e92049432e27f4463c8b9f5da2.
- **Next:** keep the four existing layouts stable; fix only defects demonstrated by automated browser or later physical-device testing.


## 29 November 2026 — explicit expedition completion

- **Branch:** `sidegame/lantern-run-expedition-completion-2026-11-29`, based on the isolated `sidegame/lantern-run` branch after PR #67.
- **Problem:** after the fourth escape the game immediately offered “Next ruin”, even though the expedition summary showed 4/4 records. The player could infer a fifth level was available or miss the completion moment.
- **Change:** the fourth successful escape now announces “Expedition complete! All 4 ruins cleared.” and the action becomes “Replay expedition”. Activating it preserves all personal records and starts again at Broken Nave. The first three successful escapes still offer “Next ruin”; failed runs still offer “Try again”.
- **Compatibility:** no state, scoring, progress storage, route layout or save format changed. The completion message is derived from the existing level index and `LEVEL_COUNT`.
- **Regression:** UI contract, fake-DOM interaction and real Chromium tests now assert the final completion message, replay label and return to the first ruin.
- **Validation:** pending the branch and PR Lantern Run workflows. No physical Android-device test is claimed.
- **Next:** keep the four layouts stable; use the completed sequence as the current vertical slice and prioritize physical-device feedback over another content expansion.


## 1 December 2026 — documentation and verification hand-off

- **Baseline:** isolated `sidegame/lantern-run` at `b332fd98e67575474ec32f8aeaee8e382b215992`; the four-ruin expedition, combined personal-best summary, direct adjacent-tile touch movement, keyboard focus, storage fallback and completion/replay sequence are already implemented.
- **Documentation correction:** the README's Chromium validation list incorrectly said “all three ruin routes” after the fourth ruin was added. It now says all four and lists the deterministic progress and blocked-storage test commands alongside the existing state/UI tests.
- **Scope:** documentation only. No puzzle layouts, movement, score formula, records, storage schema or runtime dependencies changed.
- **Prior runtime evidence:** PR #71's real Chromium completion/replay workflow `46247063589` passed on the isolated branch; PR workflow `46246989861` and feature push workflow `46246893386` passed the corresponding state, progress, UI, storage-fallback, fake-DOM and Chromium checks.
- **Not tested:** physical Android hardware remains unavailable; touch emulation is not a device test. No new runtime code was changed in this documentation hand-off.
- **Next:** keep the four-ruin mechanics frozen; perform physical Android touch/keyboard checks when a device is available, and fix only observed defects.


### 1 December 2026 — wraparound wording correction

- Corrected the README interaction-test description from a three-level wraparound to the implemented four-level fourth-to-first wraparound. The earlier README update fixed the route count but left this older phrase behind.
- Documentation only; no runtime or progress-state changes. The existing side-game CI workflow reruns all deterministic and Chromium checks on the PR.


## 2 December 2026 — semantic board rows

- **Branch:** `sidegame/lantern-grid-row-semantics-2026-12-02`, targeting the isolated `sidegame/lantern-run` branch.
- **Finding:** The board declared `role="grid"` but rendered 25 direct `gridcell` children. ARIA grid structure requires row containers between the grid and its cells; the previous markup exposed an incomplete accessibility hierarchy to assistive technology.
- **Change:** Render five `role="row"` containers, each with five `role="gridcell"` children. Rows expose one-based `aria-rowindex`; cells expose one-based `aria-colindex`. CSS now lays out each row independently while preserving the 5×5 visual board, cell selectors, movement rules and touch targets.
- **Regression coverage:** The fake-DOM interaction test checks five rows and five cells per row. The UI contract checks parent/child roles and indexes. Real Chromium checks the rendered row hierarchy and column indexes before exercising the existing keyboard, touch, scoring, persistence, completion and replay paths.
- **Compatibility:** No game-state rules, trap coordinates, score formula, storage key/schema or runtime dependencies changed.
- **Validation:** Exact PR-head push workflow `46846460361` passed all deterministic, progress, UI-contract, storage-fallback, fake-DOM and real Chromium stages. Post-merge isolated-branch workflow `46846839088` also passed. The duplicate PR-triggered workflow `46846482302` remained in progress, but the same head SHA passed the full push workflow and the merged commit passed the post-merge workflow. No physical Android test is claimed.
- **Next:** Keep the four layouts stable; prioritize physical-device feedback when hardware is available.


## 4 December 2026 — baseline re-audit / no unverified gameplay changes

- Re-read the isolated `sidegame/lantern-run` tree, current HTML interaction layer, deterministic state module, progress persistence module, and prior development log. The four-ruin route, adjacent-tile tap movement, hint score penalty, personal/expedition records, completion/replay, and semantic grid rows remain the current documented baseline.
- Current HTML says a hint costs 100 score (does not consume light); `game-state.js` increments `hintsUsed` and score subtracts 100 per hint. Progress persistence remains version 1 with a four-entry best-score array and guarded localStorage fallback.
- No code change was made: the available connector did not provide a checkout-backed Node/Playwright runner to validate a new UI/gameplay patch. Physical Android and real screen-reader testing are still outstanding. Avoid adding a fifth ruin or changing scoring absent evidence.
- Next: when executable validation is available, prioritize a regression for keyboard movement focus behavior and visible status announcements, followed by physical-device validation. Keep state and progress contracts unchanged.
- Checks actually performed: source/tree read through GitHub APIs only; no game tests or browser/device checks executed in this run.


## 17 December 2026 — fail-closed movement guards

- **Branch:** `sidegame/lantern-run-state-guards-2026-12-17`, based on isolated `sidegame/lantern-run` at `c027c7899b556991633e6af71ebc86bda736252f`.
- **Finding:** `move()` rejected non-finite light and invalid directions, but it still accepted a non-ended state with zero/negative light and coordinates outside the 5×5 board. Such states should not be advanced by the movement API; the hint API already rejects exhausted or out-of-board states.
- **Change:** Movement now returns the original state unchanged when light is exhausted or coordinates are outside the board. Normal in-board movement and all four deterministic routes are unchanged.
- **Regression coverage added:** zero light, negative light and out-of-board position each reject movement by object identity (no mutation/no move).
- **Files:** `game-state.js`, `game-state.test.js`, this log.
- **Validation:** Source and test changes committed through GitHub Contents API. No local Node/Playwright execution performed. The branch workflow is configured for push to `sidegame/**` and pull requests into `sidegame/lantern-run`; awaiting its CI result.
- **Next:** require the complete deterministic + Chromium suite to pass before merging. Keep puzzle layouts, score formula and progress schema unchanged; physical Android and real screen-reader checks remain outstanding.


## 18 December 2026 — fourth-ruin hint regression

- **Branch:** `test/lantern-fourth-ruin-hints-2026-12-18`, based on isolated `sidegame/lantern-run` at `00f0371b3013673c3e49b01ddb827812bb5cffcf`.
- **Finding:** Deterministic route tests covered all four ruins, but the hint-safety loop only exercised levels 0–2. The fourth ruin had no direct regression asserting that its first hint is safe.
- **Change:** Extend the existing hint contract loop to all four level indexes. Assert each hint is a valid direction, the hinted move is non-terminal, and hint calculation does not mutate the original run or consume lantern light.
- **Scope:** Test and documentation only. No gameplay rules, route, score formula, progress schema, or runtime dependency changed.
- **Validation:** Pending PR CI; no local Node or browser execution claimed. Physical Android and real screen-reader testing remain outstanding.
- **Next:** Merge only after deterministic and Chromium workflows succeed; then keep mechanics frozen pending device feedback.


## 20 Dec 2026 — exhaustive hint-route regression

- Added property-style deterministic coverage for every non-hazard floor cell in all four ruins. Whenever the hint system offers a direction, the test follows successive hints and verifies a safe route reaches the exit within the 12-light budget; hint lookup must not mutate the starting state.
- Test-only change; no gameplay rules, puzzle layouts, progress schema or Iron Crown campaign files changed.
- Validation is pending the `Lantern Run checks` workflow on branch `sidegame/lantern-hint-all-cells-2026-12-20`; no physical Android test is claimed.

- **Post-merge result (20 Dec 2026):** PR #90 merged into `sidegame/lantern-run` as `d0917f9680b82609bd3b8478061df1be605cc625`. Workflow run `50599982813` passed the state/progress syntax checks, deterministic state tests (including the new all-cell hint-route property checks), progress storage tests, UI contract/storage/interaction tests, and real Chromium smoke tests. Physical Android and real screen-reader testing remain outstanding.


## 21 December 2026 — malformed level-state guards

- **Branch:** `sidegame/lantern-invalid-level-guards-2026-12-21`, based on isolated `sidegame/lantern-run` at `9068e70ec321ed74aca7c3a77b75729f875fdd3c`.
- **Finding:** Movement and hint validation rejected invalid coordinates and exhausted light, but an externally malformed state with a negative, out-of-range, fractional or non-finite level index was silently interpreted as level 0 by the shared cell lookup. That could make movement/hints operate on the wrong ruin instead of failing closed.
- **Change:** Movement now rejects invalid level indexes without changing the input state; hint lookup returns null for invalid level indexes. Normal construction still deliberately normalizes an invalid requested level to Broken Nave.
- **Regression:** Added checks for negative, out-of-range, fractional and NaN level indexes across movement, hint lookup and hint-use state preservation.
- **Scope:** Side-game state/test/log only. No layout, route, scoring, progress schema, UI, runtime dependency or Iron Crown file changed.
- **Validation:** Await dedicated Node + Chromium workflow on this branch. No local test, physical Android or real screen-reader test is claimed.
- **Next:** Merge only if the complete deterministic, storage, UI and real Chromium workflow passes. Continue prioritizing state-contract hardening over new mechanics.



## 23 December 2026 — validate the lantern budget range

- **Branch:** `sidegame/lantern-light-range-guards-2026-12-23`, based on the current isolated `sidegame/lantern-run` branch.
- **Finding:** Active-run movement and hint lookup rejected non-finite or exhausted light, but accepted fractional and over-capacity values. Normal game states always start at 12 and decrement by whole moves, so valid active light is an integer from 1 through 12. Malformed values could therefore produce hints against a state the game cannot normally create.
- **Change:** Both `move` and `hint` now fail closed unless active light is an integer in the inclusive range 1–12. The original state is preserved on rejected movement; hint use also leaves it unchanged.
- **Regression:** Added cases for 0.5, 8.5, 13, NaN and Infinity, covering movement identity, null hint results and identity-preserving hint use. Existing four-ruin routes, all-cell hint property checks, level guards, score and progress tests remain unchanged.
- **Scope:** No layout, scoring, progress schema, UI or dependency changes. This is isolated to Lantern Run and does not affect Iron Crown campaign files.
- **Validation:** Changes are committed to the feature branch. The dedicated PR workflow must pass deterministic, progress, UI/storage/interaction and real Chromium stages before merge. No local Node/Playwright or physical-device run is claimed.
- **Next:** Merge only after the full workflow passes; otherwise inspect the failing assertion and correct the test or implementation based on the trace.

## 23 December 2026 — light-range guard merged

- **PR #95** passed the dedicated Lantern Run workflow `51284046620` (PR) and `51284033038` (push), including deterministic state/property checks, progress, UI/storage/interaction tests and real Chromium smoke coverage.
- PR #95 was squash-merged into `sidegame/lantern-run` as `73df1291b0e86abd80ee63f6a085d138131b1cde`.
- Active-run movement and hint lookup now reject fractional and over-capacity light values in addition to exhausted/non-finite values. The valid active budget is an integer from 1 through 12. Rejected movement and hint use preserve the original state.
- Post-merge workflow `51284287273` completed successfully. No local device or physical Android test was performed.
- **Next:** Keep four ruin layouts, scoring and progress schema stable. Continue only with defects demonstrated by state or browser evidence.


## 24 December 2026 — merge verification and hand-off

- **Baseline:** isolated `sidegame/lantern-run` after the 23 Dec light-range guard change.
- **Documentation merge:** PR #98 merged into `sidegame/lantern-run` as `23b74456eb00b747cf72536535331d93712faf95`. The PR's dedicated `Lantern Run checks` workflow `51284546608` completed successfully.
- **Post-merge validation:** workflow `51548262211` was queued at the time of this hand-off; do not treat it as passed until its result is checked.
- **Scope:** documentation-only update. No puzzle layout, movement, hint, score, progress schema, UI or runtime dependency changed.
- **Remaining limitations:** physical Android and real screen-reader testing have not been performed. No local Node/Playwright execution was performed in this session.
- **Next:** verify post-merge workflow `51548262211`; keep the four-ruin rules stable and address only defects supported by test traces or device feedback.


## 25 December 2026 — two-track audit and stability hold

- **Baseline:** isolated branch sidegame/lantern-run at 877087ae8fe22d59e755104b3d32a805ca4ce87d. Latest post-merge Lantern Run workflow 51548475749 passed.
- **Audit:** Re-read game-state.js, game-state.test.js, progress.js, README, UI controller and prior development history. The four deterministic 5×5 ruins, route/hint behavior, all-cell hint-route property coverage, invalid-level rejection, integer lantern range (1–12), score calculation, and version-1 per-ruin best-score persistence remain internally consistent with the current test contracts.
- **Decision:** No new gameplay defect was demonstrated in this audit. Do not add a fifth ruin or change scoring/storage behavior without evidence. This is a documentation-only stability hand-off; runtime files, layouts, progress schema and dependencies are unchanged.
- **Checks:** The existing merged sidegame workflow 51548475749 passed on the current branch head. A new documentation-branch workflow will rerun the deterministic, storage, UI, interaction and Chromium checks. No local checkout, physical Android, or real screen-reader test was performed today.
- **Next:** Keep the four-ruin scope stable. Prioritize physical touch/keyboard and screen-reader feedback when a device is available; fix only demonstrated defects.


## 26 December 2026 — stability audit and hand-off

- **Baseline:** `sidegame/lantern-run` after documentation PR #103 merged as `e8c7c66db43f329449eeed7e9ea8fdbb539844aa`. PR workflow `51757851547` passed before merge.
- **Audit:** Re-read `game-state.js`, deterministic state tests, README and prior development log. Existing coverage includes four deterministic escape routes, safe hints across every non-hazard floor cell, invalid level rejection, integer lantern range 1–12, hint/movement immutability and score behavior. README records keyboard, directional-button and adjacent-tile touch controls, local-storage persistence and fallback behavior.
- **Decision:** No new gameplay defect was demonstrated in this source review. Do not add a mechanic or modify state semantics merely to create activity. Preserve four ruins, scoring and progress format.
- **Validation:** Post-merge Lantern Run workflow `51924369979` was queued after today's documentation merge; verify its final result. Earlier post-merge workflow `51548475749` passed. No local Node/Playwright run, physical Android, or real screen-reader test was performed in this run.
- **Next:** Verify workflow `51924369979`; continue only with test- or device-supported defects. Keep the side game independent on `sidegame/lantern-run`.


## 27 December 2026 — validate score eligibility

- **Branch:** `sidegame/lantern-score-state-validation-2026-12-27`, based on the current isolated `sidegame/lantern-run` branch after the 26 December stability hand-off.
- **Finding:** The score function checked only the terminal outcome and clamped malformed counters. A fabricated or corrupted state marked as escaped could therefore receive a score even when its level, exit coordinates, move count, lantern balance or hint count could not result from the actual 12-light game loop.
- **Change:** Score calculation now fails closed unless the state has a valid ruin index, is at the exit, has 1–12 moves, an integer remaining-light balance from 0–12 consistent with the 12-light budget, and an integer hint count from 0–100. Existing score arithmetic is unchanged for valid escapes.
- **Regression:** Added malformed terminal-state cases for invalid levels, non-exit coordinates, zero/over-budget/fractional moves, negative/over-capacity/fractional/inconsistent light, and invalid hint counts. Existing four-route score expectations remain unchanged.
- **Scope:** Lantern Run state and test only; no layout, movement, hint, progress schema, UI, dependency or Iron Crown campaign change.
- **Validation:** Dedicated Lantern Run CI must pass deterministic, progress, UI, storage fallback, interaction and real Chromium stages before merge. No local Node/Playwright, physical Android or real screen-reader test is claimed.
- **Next:** Merge only after the complete workflow passes; preserve the four-ruin scope and score/progress storage format.


## 27 December 2026 — enforce active-run counter invariants

- Extended the score-eligibility correction after reviewing the complete state transition path: `move()` previously reset a malformed move counter to zero, and hint lookup did not validate move/hint counters. That could normalize a corrupted active state before scoring.
- Added one shared active-state validator for movement and hints. It requires valid coordinates/level, integer light 1–12, integer moves 0–11 with `moves + light === 12`, and integer hints used 0–100. Movement and hint-use preserve malformed inputs; hint lookup returns no direction.
- Added regressions for negative, fractional and over-limit move/hint counters and inconsistent move/light accounting. Existing four routes and score outputs remain unchanged.
- **Validation:** Await PR-head Node and Chromium workflow; no local Node/Playwright or physical-device test is claimed.


### 27 Dec 2026 — CI fixture correction

- The first PR workflow exposed an existing darkness-test fixture that set `light:1` while leaving `moves:0`. That fixture is now invalid under the newly enforced 12-light accounting invariant, so movement correctly rejected it before reaching the darkness outcome.
- Corrected the fixture to represent a valid active state with 11 moves and 1 light remaining. This preserves the original assertion: a safe non-goal move that consumes the final light ends in `darkness`.
- The first workflow failed at the deterministic state suite; later stages were skipped. The implementation syntax check passed. Rerun the complete PR workflow after this fixture correction; no merge until all stages pass.


## 28 December 2026 — Strict active/terminal state markers

- **Branch:** `sidegame/lantern-active-terminal-guards-2026-12-28`, created from the current `sidegame/lantern-run` head `1ea92093e5df81331630d194468624f6e3764518`.
- **Finding:** The active-state validator checked level, coordinates and counters but did not require the canonical active markers. A malformed state with a falsy non-boolean `ended` value or a stale terminal `outcome` could still be moved or hinted.
- **Change:** Active states now require `ended === false` and `outcome === null`, matching the state returned by `initial()` and non-terminal `move()`. Movement and hint lookup fail closed; hint use preserves malformed input.
- **Regression:** Added cases for numeric-zero, missing, and null `ended` markers and stale/missing `outcome` markers. Existing four-ruin routes, scoring and progress schema are unchanged.
- **Validation:** Changes are submitted for the dedicated Lantern Run Node and Chromium workflow. No local Node run or physical-device test was performed in this automation session.
- **Next:** Merge only after all deterministic, progress, UI, storage-fallback, interaction and Chromium checks pass.


## 30 December 2026 — reject impossible short escape scores

- **Branch:** `sidegame/lantern-minimum-escape-distance-2026-12-30`, based on isolated sidegame head `dcf34361cad533316079b59abdfa1e39959f8782`.
- **Finding:** The score validator required an escaped outcome, exit coordinates and consistent 12-light accounting, but accepted a fabricated escape with fewer than eight moves. The fixed start (0,4) and exit (4,0) have Manhattan distance eight, so no legal route can reach the exit in fewer moves.
- **Change:** Derive the minimum possible escape moves from the fixed start and goal coordinates and reject escaped score states below that bound. Valid route scoring is unchanged.
- **Regression:** Added fabricated one-move and seven-move escape cases with matching light totals; the actual eight-move route remains the positive control.
- **Scope:** State module, deterministic state test and this log only. No puzzle layout, scoring formula for valid runs, progress schema, UI or runtime dependency changed.
- **Validation:** Await the dedicated Lantern Run CI, including deterministic, progress, UI/storage/interaction and Chromium stages. No local Node/Playwright or physical-device test is claimed.
- **Next:** Merge only after the complete workflow passes; keep the four-ruin game and save format stable.


## 1 January 2027 — post-merge verification and stability hold

- **Baseline:** `sidegame/lantern-run`, nested project path `side-game/lantern-run/`. The branch root is not the side game; the actual game, tests and README live in the nested directory.
- **Audit:** Re-read the nested README, `game-state.js`, deterministic state tests and UI entry point. Four deterministic 5×5 ruins, the 12-move/light accounting contract, strict active-state markers, minimum eight-move escape-score guard, safe BFS hints, versioned per-ruin records, keyboard controls and adjacent-tile touch controls remain in place.
- **Validation:** Lantern Run workflow #52933513321 completed successfully on 31 Dec 2026. Its single CI job passed syntax, deterministic state tests, progress storage tests, UI contract tests, storage fallback tests, UI interaction tests, Playwright/Chromium installation and real Chromium smoke tests.
- **Decision:** No additional gameplay defect was demonstrated by this source audit. No runtime code, ruin layout, score formula or progress schema changed in this run.
- **Limitations:** No local Node execution, physical Android device, or real screen-reader test was performed. Chromium smoke coverage is automated browser evidence, not physical-device certification.
- **Next:** Keep the four-ruin scope stable. Prioritize reproducible accessibility/state-integrity defects and physical-device feedback when available; avoid speculative mechanics expansion.


## 2 January 2027 — reject active states on terminal cells

- **Finding:** The active-state validator accepted an unfinished run positioned directly on the exit or a ruin hazard. Those are terminal cells in every layout; normal movement ends the run immediately when entering either cell. Accepting such a state could allow subsequent movement/hint operations from an impossible position.
- **Change:** PR #117 added explicit rejection of the exit coordinate and every hazard coordinate in active-state validation. Movement returns the original malformed state, hint lookup returns null, and hint use leaves the state unchanged.
- **Regression:** The state test scans every cell in all four deterministic ruins and checks all three operations for every goal/hazard cell. Existing route, scoring, hint, progress and UI contracts are unchanged.
- **Merge:** PR #117 was squash-merged into sidegame/lantern-run as 71b2f105d2ee23b527be5c658f0abcd4355cb09. Feature commits: f00fcce776801ee31b5e828e6d202e96a6fa2d06 and eee6783719966dd94a2ece4b7854583de1b21e61.
- **Validation:** PR workflow 53270499902 passed the complete deterministic, progress-storage, UI-contract, storage-fallback, interaction, Playwright/Chromium installation and real Chromium smoke stages. Earlier push workflows 53270483483 and 53270496357 also passed. Post-merge branch workflow 53270441923 was still running at the time of this update.
- **Limitations:** No physical Android or screen-reader test was performed. Chromium CI is automated browser evidence only.
- **Next:** Verify post-merge workflow 53270441923. Keep the four-ruin layouts and existing progress schema stable; only add further mechanics or state rules when supported by a reproducible defect or clear player need.
