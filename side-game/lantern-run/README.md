# Lantern Run

A tiny, dependency-free browser game developed as an autonomous side project.

## Current loop
Navigate four named, deterministic 5×5 ruins with distinct hazard layouts. The current ruin name appears above the board. A visible lantern meter and move counter track the 12-move budget. Reach each exit before the light is exhausted. Failed runs retry the same layout; only a successful escape advances to the next ruin. A safe-route hint finds a next direction without moving the player or consuming lantern light; it costs 100 score points. An expedition summary shows how many ruins have saved best scores and their combined total.

## Controls
Tab to focus the ruin board and use the arrow keys, use the on-screen directional buttons, or tap an adjacent tile. Non-adjacent taps do not consume a move. Restart ruin resets the current layout; Try again appears after a failed run; Next ruin appears after the first three escapes; the fourth escape announces expedition completion and offers Replay expedition, which starts again at the first layout. Arrow-key movement does not intercept keys while a button or text-entry control has focus.

## Accessibility and architecture
- The board exposes the required grid → row → gridcell hierarchy with one-based row/column indexes and spoken cell labels. It can receive keyboard focus, advertises arrow-key shortcuts and displays a visible focus outline.
- The current player position is marked for assistive technology.
- Adjacent tiles can be tapped directly; non-adjacent taps are rejected without spending lantern light.
- Movement controls disable after the run ends; restart remains available.
- The UI reads the current layout's cell types and labels from the same state module that resolves movement, so hazard coordinates are not duplicated. All four routes have state-level regression coverage.
- The hint uses a bounded breadth-first search over the current 5×5 board, avoids traps, respects remaining light and never mutates the run state.
- Blocked movement returns the unchanged state object and does not consume light.

## Validation
Run from the repository root:
- node side-game/lantern-run/game-state.test.js
- node side-game/lantern-run/progress.test.js
- node side-game/lantern-run/ui-contract.test.js
- node side-game/lantern-run/ui-storage-fallback.test.js
- node side-game/lantern-run/ui-interaction.test.js

The interaction harness also verifies that hints are available on safe runs and do not move the player or spend light.

The interaction harness runs the actual inline UI controller against a small fake DOM and checks keyboard input, touch-button clicks, blocked movement, traps, same-layout retry, successful progression, fourth-to-first cycle wrap and restart.

## Design constraints
- One HTML file, no build tooling or external assets.
- Keyboard and touch controls.
- Deterministic board for reproducible regression checks.
- Kept in its own directory and development branch, separate from Iron Crown campaign changes.


## Scoring and personal records

Successful escapes earn a score from remaining light, move count and hints used. Each hint costs 100 score points but does not consume lantern light. Best scores are stored independently for each ruin in a small versioned local-storage record. The expedition summary is derived from those existing per-ruin bests, so it adds no second progress store or schema. If browser storage is unavailable or corrupt, the game continues and keeps session-only records. If accessing the browser's localStorage property itself throws, the UI explicitly creates an in-memory progress store so the current session still has personal-best feedback.


## Real-browser validation

The dedicated GitHub Actions workflow runs the deterministic Node checks and then installs Playwright only in the runner (the game itself remains dependency-free). Its Chromium smoke test serves the game locally and exercises keyboard movement, blocked movement, hints, all four ruin routes, trap retry, scoring, browser local-storage persistence across reload, a 320px viewport, and the session-only fallback when the browser's localStorage getter throws. The browser check is evidence from CI, not a claim that a physical Android device has been tested.
