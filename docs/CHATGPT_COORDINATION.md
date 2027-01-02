# ChatGPT Development Coordination

This document is the shared hand-off point for ChatGPT sessions working on Iron Crown.

## Repository rules

- `main` is the stable, integration branch. Do not develop unfinished features directly on it.
- Before changing code, inspect the current repository state and read this document.
- Each session works on a dedicated feature branch created from the latest `main`.
- Use focused commits with descriptive messages.
- Open a pull request from the feature branch into `main` when the feature is ready.
- Review the diff and run relevant checks before merging.
- Never overwrite another session's branch or force-push shared work.
- If two features touch the same files or systems, coordinate in this document or a GitHub Issue before editing.

## Session start checklist

1. Read this file.
2. Check the latest `main` commit and available branches.
3. Check open pull requests and issues for overlapping work.
4. Confirm the assigned feature and branch name.
5. Inspect the existing implementation before making changes.

## Feature hand-off template

Copy this section for each new feature and fill it in.

### [Feature name]

- **Status:** Planned / In progress / Ready for review / Merged / Blocked
- **Session:** A / B
- **Branch:** `feature/...`
- **Goal:**
- **Files expected to change:**
- **Systems affected:**
- **Implementation notes:**
- **Checks performed:**
- **Known limitations or bugs:**
- **Pull request:** #20.
- **Next action for the other session:**

## Update protocol

At the start of a work session, read the latest version of this document and inspect GitHub for newer commits, issues, and pull requests.

At the end of a work session, update the relevant feature hand-off with:
- what changed and the commit SHA;
- files changed;
- checks actually performed (do not claim tests that were not run);
- unresolved issues;
- the exact next action.

Use GitHub Issues for substantial tasks or questions that need a discussion thread. Use pull-request comments for review feedback. This document is the concise project-wide status and hand-off log.

## Current baseline

The current stable implementation is whatever is present on `main`. Do not rely on notes from an older chat as a substitute for checking the repository.

## Battle simulation core — Session A

- **Status:** In progress; simulation contract v1 implemented on a feature branch.
- **Session:** A.
- **Branch:** `feature/battle-core`.
- **Goal:** Supply an authoritative, testable battle simulation that can power the separate battlefield presentation and later connect to campaign encounters.
- **Commits:** `5a855bcd19439c0dd347bbedab2809de14d252d7` (simulation core); `585f4f9a02d7756eff788a45e431a18f5f7e3933` (contract tests); `9c09475083fedf8ec55bad853247a381e7db571b` (initial unit formations included in `battle:started`).
- **Files changed:** `js/battle/battle-simulation.js`; `tests/battle-simulation.test.js`.
- **Contract:** `battle:started`, `battle:player-input`, `battle:order-issued`, `battle:state-updated`, and `battle:ended`. `battle:started` includes both normalized rosters and initial `friendlyUnits` / `enemyUnits` with positions. Simulation is authoritative for movement, AI, damage, morale, casualties, and outcomes; the view renders snapshots and sends input/orders.
- **Initial field cap:** 12 friendly soldiers and 12 enemy soldiers, plus the player hero. This is not a cap on the campaign army; v1 fields the first eligible roster entries up to the cap.
- **Checks performed:** JavaScript source loaded in an isolated VM; contract test file executed with a lightweight Node API shim; 12-per-side cap, rejected invalid orders, accepted valid orders, active battle progression, and exactly-once battle-end event all passed.
- **Known limitations:** Not yet loaded by `index.html`; no campaign encounter entry/return integration, persistent casualty application, retreat input, terrain-specific movement, formations, or browser/device performance test yet. Roster overflow is currently held outside the battle but v1 result application still needs explicit reserve handling.
- **Pull request:** To be opened by Session A.
- **Next action for Session B:** Build the battle presentation module on a separate branch under `js/battle/` using the event names and payload shapes agreed in PR #1. Do not edit `js/battle/battle-simulation.js`, `js/game.js`, `js/core/state.js`, `js/core/save.js`, or `index.html` without coordination.


### Battle simulation upgrade — reserve-safe result accounting

- **Status:** Implemented on `feature/battle-core`; awaiting execution of the expanded test suite and review.
- **Session:** A.
- **Commits:** `c298b9fc219f55889ad0ba2e9304fdc4fb560c5f` (reserve-safe simulation results); `46317f58dc65b8449a097ce28f6c9e69022a67d5` (expanded tests); `006866e7b760f3b83f606ec744cfd26f10189944` (assertion correction).
- **Files changed:** `js/battle/battle-simulation.js`; `tests/battle-simulation.test.js`.
- **Upgrade:** The 12-per-side field cap now explicitly separates fielded soldiers from unfielded campaign reserves. Battle results report fielded survivors, untouched reserves, total survivors by troop type, and field casualties. The hero attack cooldown is now consumed only when a valid in-range, forward-facing attack is accepted.
- **Compatibility:** Existing event names and primary payload structure are retained; `battle:ended` gains `fieldedSurvivors` and `reserves` breakdowns. Campaign integration must apply casualties only to fielded troops and carry reserves through unchanged.
- **Checks:** Latest simulation source passed an isolated V8 execution check: 12-per-side cap, valid/invalid orders, reserve preservation (8 foot + 4 archer reserves), survivor/casualty totals, stale battle input rejection, victory outcome, and exactly-once end event. The committed Node test file has not been run under Node. No browser/device test has been run.
- **Next action for Session B:** Continue the renderer against the existing event contract. Use `battle:started.friendlyUnits` / `enemyUnits` for formation placement and `battle:state-updated` for live snapshots. Do not infer campaign losses from total party size; wait for the new `battle:ended` reserve/fielded breakdown.


### Recruitment, trust and motivations — Day 36

- **Status:** Core recruitment service and focused tests committed on a feature branch; integration with campaign UI/state is not yet done.
- **Session:** Gameplay / recruitment.
- **Branch:** `feature/recruitment-motivations`.
- **Goal:** Establish a testable recruitment rule set where individual trust, commander reputation, background, motivation and explicit requirements affect willingness and price.
- **Files changed:** `js/characters/recruitment.js`; `tests/recruitment.test.js`.
- **Implementation:** Candidate records have stable IDs, names, roles, backgrounds, motivations, base costs, trust and optional minimum-trust/reputation requirements. Quote/recruit operations distinguish unavailable candidates, insufficient requirements and insufficient funds. Trust and reputation lower prices; selected high-trust/high-reputation recruits can volunteer for free. Recruited IDs cannot be recruited twice. Candidate data is not capped at a tiny fixed roster size.
- **Checks:** Test cases were authored for poor-reputation/high-cost recruitment, volunteer recruitment, duplicate recruitment, requirements, insufficient funds without mutation, and a 150-candidate roster. Tests have not yet been executed in this session; no browser/device test has been run.
- **Known limitations:** This is an isolated service, not yet connected to the live settlement recruitment UI, campaign save/load, chronicle, companion/officer assignments or army roster. Reputation is currently an input to the service; the campaign still needs a principled reputation/history system. Motivation currently adjusts recruitment price and volunteer eligibility; richer personal dialogue and changing goals remain future work.
- **Next action:** Execute the test file in a Node-compatible environment; then coordinate an integration contract with the gameplay owner before touching shared campaign state, save code or `js/game.js`.


### Recruit loyalty and motivation responses — Day 37

- **Status:** Standalone loyalty service and focused tests committed on `feature/recruit-loyalty`; not yet integrated into campaign interactions or recruitment UI.
- **Session:** Gameplay / character systems.
- **Branch:** `feature/recruit-loyalty` (based on `feature/recruitment-motivations`).
- **Goal:** Make a recruit's motivation matter after joining, so the player's treatment of troops shapes trust and morale over time.
- **Files changed:** `js/characters/loyalty.js`; `tests/loyalty.test.js`.
- **Implementation:** Adds stable-ID recruit records, trust and morale (0–100), motivation-specific responses to pay, neglect, protection, abandonment, victories, defeats, promises, training, discoveries, reckless orders, safe retreats and vengeance. Calculates a readable standing (loyal / steady / wavering / discontented) and an attention flag. Event IDs prevent the same campaign event from changing a recruit twice. Snapshot/restore retains trust, morale and recent event IDs; history is bounded to 200 IDs per recruit.
- **Checks:** Focused test cases were authored for motivation effects, duplicate-event protection, invalid actions/IDs, stable identity and snapshot/restore. They have not been run under Node or in a browser in this session. No device/performance test has been run.
- **Known limitations:** This service does not yet receive actual campaign events; it does not automatically make anyone leave, die, or change party. The campaign needs to decide which events are emitted and when. No dialogue, UI, save adapter, or chronicle integration yet. The service is deliberately advisory: poor standing flags a recruit for attention rather than silently removing them.
- **Next action:** Run both recruitment and loyalty tests together, agree an event contract with the campaign/gameplay owner, then integrate through a dedicated adapter rather than directly modifying shared state or save files.


### Campaign loyalty event adapter — Day 38

- **Status:** Adapter and focused test file committed on a feature branch; ready for isolated review, not live campaign integration.
- **Session:** Gameplay / character systems.
- **Branch:** `feature/campaign-loyalty-adapter` (branched from `feature/recruit-loyalty` to preserve Day 36–37 work; that branch was six commits ahead of `main` and zero behind at session start).
- **Goal:** Define a narrow, explicit bridge from gameplay-owned campaign events into the existing recruit loyalty service without editing shared campaign state, battle simulation, save code or the main UI.
- **Files changed:** `js/characters/campaign-loyalty-adapter.js`; `tests/campaign-loyalty-adapter.test.js`.
- **Implementation:** Maps explicit troop events (payment, protection, abandonment, promises, training, discovery, reckless orders, safe retreat and avenging) to loyalty actions. Provides a separate battle-result method for victory/defeat and requires the caller to supply stable participant recruit IDs. Requires unique event IDs, relies on the loyalty service's duplicate protection, returns per-recruit results, and emits a Chronicle-ready record only when a recruit's standing tier changes.
- **Checks:** Test cases authored for event mapping, unsupported events, missing IDs, duplicate event protection, battle outcome mapping and Chronicle transition records. After correcting the test expectations and formatting, 11 direct isolated V8 smoke checks passed, including exactly-once event handling and a standing-tier Chronicle transition. The committed Node test file has not been run under Node; no browser, campaign integration or device test has been run.
- **Known limitations:** This is an adapter contract, not automatic wiring. The repository's battle simulation currently reports battle outcomes and troop-group data but does not provide stable individual campaign recruit IDs for all participants. The gameplay owner must pass the actual participant IDs and call the adapter at the correct campaign event point. No existing campaign event bus or Chronicle API was assumed or modified.
- **Pull request:** Draft PR #6: https://github.com/nimrodqwe-design/iron-crown/pull/6 (open, not merged; review and Node tests pending).
- **Next action:** Issue #7 tracks the stable character-ID and campaign event ownership decisions. See `docs/CAMPAIGN_CHARACTER_CONTRACT.md` on the documentation branch for the proposed schema, event envelope, save migration and battle participant mapping. Do not wire shared files until owners agree.


### Campaign character integration boundary — Day 39

- **Status:** Verified current campaign constraints and documented a proposed integration contract on a documentation-only branch; waiting for workstream ownership decisions.
- **Session:** Gameplay / character systems.
- **Branch:** `docs/campaign-character-contract` (created from latest `main`).
- **Files changed:** `docs/CAMPAIGN_CHARACTER_CONTRACT.md`.
- **Goal:** Define stable campaign-scoped character IDs, event IDs, battle participation mapping, save migration and ownership boundaries before connecting the standalone recruitment/loyalty services to shared campaign files.
- **Verified baseline:** `state.troops` is an aggregate number; save version is 5; the event bus module exists but is not wired by `js/game.js`; settlement recruitment only increments the aggregate count; battle unit IDs are battle-local; no Chronicle module is present in the main file tree.
- **Implementation:** Documentation only. Proposed a persistent named-character roster, monotonic campaign-scoped ID sequences, no fabricated individual identities for existing generic troops, explicit event envelopes, named battle participant mapping, save version 5 migration strategy, and clear file ownership boundaries.
- **Coordination:** Opened Issue #7 to collect decisions from campaign/gameplay and battle owners. PR #6 remains a draft and is not merged.
- **Checks:** Read current `main` implementations of state, save, event bus, game, shell and battle simulation; inspected open PRs and branches. No gameplay code changed; no browser/device test applies to this documentation-only milestone.
- **Known limitations:** Proposed schema is not implemented. Stable IDs, save migration, event producers, battle participant mapping and Chronicle persistence remain future work.
- **Next action:** Obtain owner agreement on Issue #7, then implement the roster/ID layer in an isolated branch with tests before touching campaign save or UI integration.


### Campaign character roster foundation — lead integration

- **Status:** Ready for review; isolated foundation, not yet wired into live campaign state.
- **Branch:** `feature/campaign-character-roster`.
- **Goal:** Provide one stable identity layer for named companions/officers/specialists while preserving aggregate `troops`.
- **Files changed:** `js/characters/campaign-roster.js`; `tests/campaign-roster.test.js`.
- **Implementation:** Generates immutable campaign-scoped `char-N` IDs, never derives identity from names or array positions, snapshots `nextId` and characters, and restores without ID reuse. Existing saves are untouched because save version migration has not yet been integrated.
- **Checks performed:** Focused Node test file added but not executed in this session; no browser/device test.
- **Known limitations:** Not yet included by `index.html`, `js/core/state.js`, or `js/core/save.js`; recruitment and loyalty services are not yet wired to it.
- **Next action:** Execute the focused test, then add save v5→v6 migration and a single authoritative state entry point before connecting recruitment UI.


### Daily lead hand-off — 15 Nov 2026

- **Iron Crown:** PR #11 (stable campaign character roster foundation) was reviewed and merged after its focused Node test passed in an isolated execution environment. Merge commit: `aa75882e6a3db6a54c809d35a5ac0f2c389ada8c`.
- **Iron Crown integration status:** The roster is now available on `main`, but it is deliberately not yet wired into live campaign state or save data. Next critical slice is a backward-compatible save migration and one authoritative campaign-state entry point; recruitment must then use that entry point rather than duplicating character state.
- **Side game:** PR #10 was re-inspected as clean and mergeable and merged into `sidegame/lantern-run`. Merge commit: `d2f1b0835d228952eb82e3b5369fec85d4f99942`. The browser UI now delegates movement/outcomes to the deterministic state module.
- **Checks actually run:** `node tests/campaign-roster.test.js` passed in an isolated copy of the committed PR #11 source. No Iron Crown browser/mobile/save runtime test was run this session. Lantern Run's existing deterministic state checks had previously been run; no new browser runtime test was run today.
- **Blockers:** PR #4 world resources remains a separate conflict/reconciliation task and was not force-merged. Browser/device validation remains outstanding for both projects.


### Campaign roster and save v6 integration — lead gameplay (16 Nov 2026)

- **Status:** Merged into main through PR #13.
- **Branch:** feature/campaign-save-v6-roster (merged; branch retained).
- **Goal:** Make the named-character roster part of the single authoritative campaign state and persist it without changing aggregate troop counts.
- **Files changed:** js/characters/campaign-roster.js, js/core/state.js, js/core/save.js, js/game.js, index.html, sw.js, tests/campaign-roster.test.js, tests/campaign-save.test.js, .github/workflows/javascript-checks.yml, docs/CAMPAIGN_CHARACTER_CONTRACT.md.
- **Implementation:** Roster snapshots are v2 and carry a campaign token, monotonic campaign-scoped character IDs and monotonic event IDs. The roster manager is owned by the campaign state object. Save version 6 persists the roster; v5 migration preserves the aggregate troop count and creates an empty roster rather than inventing historical characters. Newer-version saves are not overwritten. The roster script is loaded before state and included in the service-worker shell cache v12.
- **Compatibility:** Existing generic soldier recruitment remains aggregate and unchanged. The new roster does not yet affect army headcount, settlement recruitment, loyalty, or battle results.
- **Checks:** GitHub Actions run 43843577129 passed JavaScript syntax and all six then-existing Node tests, including roster and save migration coverage. No browser, mobile, local-storage browser runtime or offline test has been performed.
- **Known limitations:** Named recruit UI/action, recruitment-service adapter, campaign event producers, persistent battle participant IDs and campaign battle result application remain future work.
- **Next action:** Verify the workflow results. If green, review and merge this foundation; then add one transactional named-companion recruitment action using the same roster and existing gold state.

### Repository status corrections — 16 Nov 2026

- PR #6 (recruitment, loyalty and campaign adapter services) is merged into main at 81e0a99e05d0ed59e77a3eec837cab638b703329; older entries above that call it a draft are historical.
- PR #11 (stable roster module) is merged into main at aa75882e6a3db6a54c809d35a5ac0f2c389ada8c.
- PR #12 (15 Nov hand-off) is merged into main at 8f8db9f30d4b5fc6a9d8e884de8a617e634526c4.
- PR #10 (Lantern Run UI/state connection) is merged into the isolated sidegame/lantern-run branch at d2f1b0835d228952eb82e3b5369fec85d4f99942; it is not an Iron Crown campaign change.
- PR #4 (world resource sites) is closed as superseded by PR #15. Its feature/demo-world-resources branch and all commits are preserved; the reconciled map layer is now on main.
- PR #2 remains an isolated battlefield presentation reference, not a campaign-integrated feature. Preserve it until a coordinated renderer integration review.
- PR #1's coordination-only proposal is closed as superseded by Issue #7 and the current lead directive; its branch and discussion history are preserved. Issue #7 remains open for named recruitment and loyalty integration.
- The feature/battle-core branch's battle simulation and test file are byte-identical to the corresponding files on main; its ahead/behind count reflects branch history and documentation, not an additional simulation patch to merge.


### Demo-world resource reconciliation — lead integration (16 Nov 2026)

- **Status:** Merged into main through PR #15.
- **Branch:** feature/demo-world-resource-reconciliation (merged; branch retained).
- **Source preserved:** PR #4 was closed as superseded after its useful changes were reapplied; feature/demo-world-resources remains intact for reference.
- **Changes:** 12 validated resource-site records; SVG markers; category filter and visible count; persistent inspection panel; keyboard activation and Escape close; focus return to the map; markers excluded from drag/free-roam input; non-interactive region landmarks.
- **Integration protection:** The current save v6 and campaign roster callbacks in js/game.js are retained. sw.js advances from shell v12 to v13 while preserving the campaign-roster.js cache entry. No gathering, production, inventory stock or save-state mutation was introduced.
- **Validation:** GitHub Actions run 43844525553 passed JavaScript syntax and all eight Node test files, including world-catalogue and map-UI contract tests. No browser, mobile, save/load runtime or offline-launch test has been performed.
- **Ownership update:** The current 16 Nov user directive supersedes older two-conversation ownership notes: this lead manages the entire Iron Crown repository. Existing map work remains preserved and is being integrated in place, not discarded or overwritten.
- **Next action:** Add a transactional named-companion recruitment action that writes to this roster and the existing campaign gold state without duplicating soldier counts.


### Final daily hand-off — 16 Nov 2026

- **Current main:** c79ced134beefcb9153670223f16393333d3b0cd.
- **Iron Crown PR #13:** merged save v6 and authoritative roster foundation (dad34d81f9529e178a13361b857cfacf04165c8a).
- **Iron Crown PR #15:** merged reconciled demo-world resource map (c79ced134beefcb9153670223f16393333d3b0cd).
- **Old PR #4:** closed as superseded; feature/demo-world-resources branch retained.
- **Old PR #1:** closed as superseded; coordination branch retained.
- **PR #2:** remains an isolated draft reference and is not integrated into the campaign.
- **Side game PR #14:** merged into sidegame/lantern-run at f0e90fe8748d6cdd6c36375f7761f39e87eea90b.
- **Iron Crown checks:** run 43843577129 passed syntax and six Node tests; run 43844525553 passed syntax and eight Node tests.
- **Lantern Run checks:** PR run 43843855783 and post-merge push run 43844035863 passed deterministic state and UI-contract checks. An earlier test-only failure was corrected in commit 816156f; no browser runtime test has been performed.
- **Known untested areas:** browser play, mobile touch behaviour, save/load in a browser, offline launch and real device performance.
- **Next Iron Crown priority:** named-companion recruitment integrated with the roster, with transactional gold deduction and no aggregate troop double-counting.
- **Next Lantern Run priority:** add a DOM-level interaction harness or perform a real browser smoke test for keyboard/touch controls, panel rendering and restart.


### Named companion recruitment — lead integration (17 Nov 2026)

- **Status:** Implemented on `feature/named-companion-recruitment`; awaiting automated checks and PR review.
- **Goal:** Connect notable settlement recruits to the authoritative campaign roster and existing gold state without changing generic troop accounting.
- **Files changed:** `js/data/recruits.js`, `js/characters/campaign-recruitment.js`, `js/characters/campaign-roster.js`, `js/characters/recruitment.js`, `js/game.js`, `index.html`, `styles/main.css`, `sw.js`, `tests/campaign-recruitment.test.js`, `tests/campaign-save.test.js`, `tests/recruitment.test.js`, `docs/CAMPAIGN_CHARACTER_CONTRACT.md`.
- **Implementation:** Adds Mara Venn (Kingsbridge), Iven Rook (Highcourt) and Sella Quill (Silverkeep). The town panel shows only the candidates assigned to the visited settlement. Recruitment quotes use the existing pricing service, then add the named character to the campaign roster and deduct the quoted amount from authoritative `state.gold`. Persisted `candidateId` prevents a candidate being recruited twice after save/load. Specialist is an accepted role. The generic soldier action and aggregate `state.troops` are unchanged.
- **Compatibility:** `candidateId` is optional additive roster metadata; older version-6 records hydrate with `null`. No save-version bump. Service-worker shell cache advances from v13 to v14 and includes the new modules.
- **Design boundary:** No authoritative reputation field exists yet; the adapter uses a neutral reputation baseline of 50. No loyalty events or battle participation mapping are wired in this slice.
- **Checks:** Added campaign-recruitment tests and extended save/recruitment tests. Automated workflow not yet observed at hand-off; no browser, mobile, save/load browser runtime or offline test performed.
- **Next action:** Inspect the PR diff and GitHub Actions result. Merge only if all JavaScript syntax and regression tests pass; then proceed to persistent party membership and loyalty-event integration.


### Daily development hand-off — 17 Nov 2026

- **Current main before this documentation PR:** `05018d50ab94b6c3cf507b97ab783bc1451b7346`.
- **Iron Crown PR #17:** named settlement recruitment merged into main as `05018d50ab94b6c3cf507b97ab783bc1451b7346`. Adds Mara Venn at Kingsbridge, Iven Rook at Highcourt and Sella Quill at Silverkeep; uses the existing recruitment pricing service; persists optional `candidateId`; deducts authoritative campaign gold; preserves generic soldier recruitment and aggregate `state.troops`.
- **Iron Crown checks:** PR branch run 44051187245 passed JavaScript syntax checks and all nine Node test files. Post-merge main run 44051514383 passed the same suite. GitHub Pages deploy run 44051516028 completed successfully.
- **Iron Crown limitations:** no browser, Android viewport, browser local-storage save/load, offline-launch or real device performance test has been performed. Recruitment reputation currently uses a neutral baseline of 50 because no authoritative campaign reputation field exists.
- **Issue #7:** updated with PR #17 completion. Remaining work is active-party membership, loyalty-event producers/replay persistence, named battle participants and exactly-once campaign battle outcome application.
- **World Issue #5:** map/resource layer remains informational and merged through PR #15 (`c79ced134beefcb9153670223f16393333d3b0cd`). Issue remains open for browser/mobile/save/offline runtime validation.
- **Battle prototype PR #2:** remains an isolated draft reference. It is not connected to campaign state, battle simulation events, saves or persistent participants; do not merge it as finished campaign gameplay.
- **Branch reconciliation:** battle-core simulation and test files are byte-identical to main. Recruitment/loyalty feature branches contain historical versions of code already merged through PR #6; preserve these branches rather than re-merging stale diffs. World reconciliation branch source data is already represented on main; its older game.js differs due to later campaign integration and should not overwrite main.
- **Track B — Lantern Run:** PR #18 merged into `sidegame/lantern-run` only (not main), merge commit `dd6d59a6d58ff729506716fa96863ed615e1970a`. Added a fake-DOM harness that executes the actual UI controller and checks keyboard/buttons, blocked movement, focus guard, trap/escape endings and restart. Workflow run 44051414407 passed state, UI-contract and DOM-interaction checks; post-merge branch run 44051588845 passed all three. No real browser or Android device test performed. The side game remains isolated in `side-game/lantern-run/` and its dedicated branch.
- **Next Iron Crown priority:** design and persist active-party membership for named companions without changing aggregate troop counts; then connect loyalty actions and explicit named battle participants.
- **Next Lantern Run priority:** perform a real browser/mobile smoke test when a browser environment is available, then tune the small board's feedback and replayability based on observed behavior.


### Persistent party management — 18 November 2026

- **Status:** Merged into `main` through PR #20.
- **Branch:** `feature/persistent-party-management`.
- **Merge commit:** `4f0c1e0abafa9c60e53c9685747d1c590765928d`.
- **Goal:** Assign named roster characters to a saved active party without converting generic troops into individual records.
- **Files:** `js/characters/party.js`, `js/core/state.js`, `js/core/save.js`, `js/game.js`, `index.html`, `styles/main.css`, `sw.js`, `tests/party.test.js`, `tests/campaign-save.test.js`, `tests/map-resource-ui.test.js`, `docs/CAMPAIGN_CHARACTER_CONTRACT.md`, `README.md`.
- **Implementation:** Adds ordered `activePartyIds` with a four-character capacity. Assignments validate against the campaign roster, preserve assignment order, reject duplicates/unknown IDs and leave aggregate `troops` unchanged. The Company panel exposes assignment/removal. Save v7 migrates v5/v6 campaigns and filters stale/duplicate IDs during load.
- **Checks:** JavaScript syntax and all 10 Node test files passed in GitHub Actions run 44265206031 on the final PR head. No browser/mobile/offline runtime test was performed.
- **Known limitations:** Active-party membership is not yet passed into the battle simulation. Loyalty events are still not produced by campaign actions.
- **Next action:** Connect explicit active-party participant IDs to the battle encounter and result adapter while preserving reserve accounting and aggregate troop counts.

### Branch reconciliation — 18 November 2026

- Current `main` is `4f0c1e0abafa9c60e53c9685747d1c590765928d`.
- Only open PR is #2, the standalone battlefield reference prototype. It remains draft and is intentionally not merged as integrated gameplay.
- The roster/save, named-recruitment and world-resource changes are already represented on `main`. Their older branches are historical references; do not re-merge stale diffs. The old save-v6 branch is behind and must not overwrite save v7.
- `feature/battle-core` has battle simulation and test blobs byte-identical to `main`; no code re-merge is required. Campaign battle entry/exit, persistent participant mapping and result application remain incomplete.
- `feature/campaign-loyalty-adapter` has adapter and loyalty service files byte-identical to `main`. The service exists, but live campaign action producers and loyalty-state persistence are not connected.
- Side game PR #21 merged into `sidegame/lantern-run` only, merge commit `76020a9cfd5239930b1c88b2fdd965140a243c23`. Lantern Run now cycles through three deterministic ruin layouts; state, UI contract and fake-DOM interaction checks passed in workflow run 44264871440. No real browser or Android device test was performed.
- Side game remains isolated under `side-game/lantern-run/` on `sidegame/lantern-run`; its changes are not part of Iron Crown `main`.


### Campaign battle outcomes — lead integration (19 Nov 2026)

- **Status:** Merged into `main` through PR #23 (`ce74ffa02e43bcfdcf1bdec572271fa931e03e22`).
- **Goal:** Connect active named-party membership to the existing battle simulation and apply outcomes once to authoritative campaign state.
- **Files:** `js/battle/battle-simulation.js`, `js/characters/campaign-battle.js`, `js/characters/campaign-roster.js`, `js/characters/party.js`, `js/core/state.js`, `js/core/save.js`, `js/game.js`, `index.html`, `sw.js`, focused battle/save/party/UI tests, README and campaign contract.
- **Implementation:** Hostile roaming encounters now run through the existing deterministic battle simulation rather than the previous power-comparison shortcut. Active named party members are sent as explicit stable character IDs and fielded before generic foot troops. The simulation returns participant IDs and named-character survival outcomes. Campaign application updates generic troop survivors from the `foot` group only, hero health, victory rewards, defeated-party state, and participant trust/morale through the existing loyalty adapter. Named characters who fall become `recovering`, are removed from the active party and cannot be reassigned while recovering.
- **Replay safety:** Save version 8 adds a bounded last-200 resolved battle ID ledger. Encounter event sequence is saved before simulation; result application checks the ledger before changing rewards, casualties or loyalty.
- **Important limitation:** Current campaign encounters use automatic tactical resolution. The separate battlefield prototype PR #2 remains an unmerged reference; player-controlled battlefield presentation, retreat UI and real browser/mobile playtesting are not included in this slice.
- **Checks:** Added focused Node tests for campaign battle mapping, participant outcomes, retreat, party recovery and v7→v8 migration. CI result pending at hand-off; no browser, mobile, local-storage runtime or offline launch test performed.
- **Next action:** Build the player-controlled battlefield renderer on top of the same simulation contract. Preserve PR #2 as a visual/reference source until its independent logic is reconciled; do not import its duplicate battle simulation.



### Final daily hand-off — 19 Nov 2026

- **Iron Crown main:** `ce74ffa02e43bcfdcf1bdec572271fa931e03e22` — campaign encounters now use the existing battle simulation through PR #23. Named active-party IDs are passed into battle and returned with survival outcomes; generic `foot` survivors and reserves remain separate; hero health, victory rewards, defeated-party state and participant loyalty are applied once. Save v8 stores the last 200 resolved battle IDs and migrates v5/v6/v7 saves.
- **Iron Crown checks:** GitHub Actions run 44487667971 passed JavaScript syntax and all 11 root Node tests. No browser, Android, browser save/load or offline runtime test was performed.
- **Iron Crown remaining:** current encounters auto-resolve tactically; player-controlled battlefield presentation, retreat UI, recovery actions and non-battle loyalty event producers remain future work. PR #2 remains an open draft reference and is not merged as integrated gameplay. Issue #5 remains open for map runtime validation; Issue #7 remains open for remaining loyalty and battle presentation work.
- **Lantern Run:** PR #24 merged into `sidegame/lantern-run` as `b504a0ae03b8fc52499903f505a1a8211c5340d4`. Free BFS hints avoid hazards, respect remaining light and do not mutate game state. Side-game workflow run 44487253224 passed state, UI-contract and fake-DOM interaction checks. No real browser/device test performed.
- **Next Iron Crown priority:** player-controlled battlefield renderer and encounter choice using the authoritative simulation; do not duplicate simulation logic from PR #2.
- **Next Lantern Run priority:** continue small deterministic gameplay improvements; preserve the 5×5 board, no-dependency architecture and testable state/UI boundary.


### Companion recovery follow-up — 19 Nov 2026

- **Status:** Merged into `main` through PR #27 (`7d2e7a26600eaffe993231f7259b313d24359b13`).
- **Reason:** Battle PR #23 introduced the `recovering` status and prevented reassignment, but the game did not yet provide a recovery action. That would leave fallen companions unavailable indefinitely.
- **Change:** A two-hour camp rest now returns recovering named characters to `available`, increases morale by 10 (clamped to 100), refreshes the Company panel and saves. Players must manually reassign recovered characters.
- **Checks:** PR workflow run 44488043913 passed JavaScript syntax and all 11 root Node test files. The main post-merge syntax/deployment workflows were still running at this hand-off. No browser/mobile runtime test performed.
- **Next action:** Continue toward player-controlled battlefield presentation; retain the recovery test and require camp rest before a recovering character can rejoin.


### Final daily hand-off — 19 Nov 2026 (post-recovery)

- **Iron Crown main:** `7d2e7a26600eaffe993231f7259b313d24359b13`. PR #23 connected hostile campaign encounters to the authoritative battle simulation and applied participant outcomes exactly once. PR #27 added a two-hour camp recovery action for named characters who fall in battle. Save schema remains v8; generic troops remain aggregate and unfielded troops remain reserves.
- **Iron Crown CI:** PR #23 workflow run 44487667971 passed JavaScript syntax and all 11 root Node tests. PR #27 workflow run 44488043913 also passed all 11 root Node tests. Main post-merge workflow 44488334340 and Pages deployment 44488334331 were pending at hand-off; do not claim their final result until rechecked.
- **Open work:** PR #2 remains the only open PR, a draft standalone battlefield presentation reference. It is not integrated campaign gameplay and must not replace the authoritative simulation. Issue #5 remains open for browser/mobile/offline map validation. Issue #7 remains open for general non-battle loyalty event producers, Chronicle deferral and battle presentation work.
- **Branch reconciliation:** PR #26 was closed as superseded by PR #27; its branch is preserved. No historical feature branch was deleted. Old battle-core and loyalty branches remain references because their relevant service code is already on main.
- **Lantern Run:** PR #24 merged into `sidegame/lantern-run` as `b504a0ae03b8fc52499903f505a1a8211c5340d4`. Free safe-route hints use BFS, avoid traps, respect remaining light and do not mutate state. Post-merge workflow run 44487636410 passed all three side-game test groups. No real browser/device test performed.
- **Next Iron Crown priority:** build a player-controlled renderer and encounter choice on the current battle event contract; then test browser/mobile and save/offline flows.
- **Next Lantern Run priority:** continue deterministic, low-dependency gameplay refinements; a real browser smoke test remains outstanding.


### Player-controlled campaign battlefield — 20 Nov 2026

- **Status:** Merged into `main` through PR #29 as `36ff25a58b06ce6c6c38d847e7837b2ef02bb1fd`.
- **Goal:** Replace automatic hostile encounter resolution with a player-controlled presentation while keeping `js/battle/battle-simulation.js` authoritative.
- **Files changed:** `js/battle/battle-view.js`, `js/characters/campaign-battle.js`, `js/game.js`, `index.html`, `styles/battle.css`, `sw.js`, `tests/battle-view.test.js`, `tests/campaign-battle.test.js`, `tests/map-resource-ui.test.js`.
- **Implementation:** Hostile map encounters now open a canvas battlefield. Keyboard and touch controls move the commander; Attack sends player input; Advance/Hold/Regroup issue simulation orders; Retreat resolves through the existing campaign result path. Campaign stepping applies the result exactly once, preserving the existing named-character, aggregate-troop, reserve, loyalty and save contracts. New assets are included in shell cache v17.
- **PR #2 reconciliation:** Its standalone prototype remains an open draft reference. Its duplicate combat loop was not imported; its useful presentation ideas were adapted to the current simulation contract. The PR branch remains 3 commits ahead and 16 behind main, so it is not safe to merge wholesale.
- **Checks:** GitHub Actions run 44705828926 passed JavaScript syntax and all root Node test files, including the new fake-canvas/fake-DOM battlefield interaction test and campaign-controller input/order/retreat tests. A first run exposed an outdated v16 cache assertion; the test was updated to v17 and the full suite passed. No real browser, Android-device, browser save/load, or offline-launch test was performed.
- **Known limitations:** The battlefield is a first integrated renderer, not a terrain/formation editor. In-progress battle state is not persisted mid-fight; encounter start and resolved outcomes are saved. Browser/device runtime validation remains outstanding.
- **Next action:** Perform real browser smoke testing and validate mobile pointer controls before extending battle mechanics.

### Lantern Run run-control correction — 20 Nov 2026

- **Status:** Merged into `sidegame/lantern-run` through PR #30 as `f907181dcc3a21ea73e6c839eb32fcec34eb4c94`; isolated from Iron Crown main.
- **Change:** An active run now offers `Restart ruin`; a failed run offers `Try again` and retries the same layout; only a successful escape offers `Next ruin`. Completing the third layout wraps to the first. This prevents a failed puzzle from being skipped by pressing restart.
- **Files changed:** Side-game `index.html`, UI contract test, fake-DOM interaction test and README.
- **Checks:** Lantern Run workflow runs 44705629585 and 44705587920 passed deterministic state, UI contract and fake-DOM interaction tests. No real browser or Android-device test was performed.
- **Next action:** Prioritize a real browser smoke test rather than adding more mechanics.


### Active battle checkpoint and resume — 20 Nov 2026

- **Status:** Merged into `main` through PR #32 as `6cdbe9ff328173f2e9b3677a4d6d394275a19730`; latest feature-branch GitHub Actions run 44708570322 passed.
- **Goal:** Preserve an in-progress player-controlled campaign battle across reloads without applying a result twice or changing campaign casualties/rewards.
- **Implementation:** Battle simulation exposes a version-1 active-state serializer and guarded restore path. The campaign battle adapter serializes the pending enemy/participant mapping with the simulation state and restores only when the enemy is not already defeated and the exact active-party IDs still match. Save schema advances from v8 to v9; v5-v8 migration preserves existing campaign values. The campaign checkpoints on initial battle save, every five seconds while active, page hide and visibility change. Invalid checkpoints are discarded without applying a result. If animation-frame support is absent, the valid checkpoint is retained.
- **Presentation detail:** Named battle units now carry their recruit names into the simulation snapshot and the battlefield draws those labels above the named units.
- **Files:** `js/battle/battle-simulation.js`, `js/battle/battle-view.js`, `js/characters/campaign-battle.js`, `js/core/state.js`, `js/core/save.js`, `js/game.js`, `sw.js`, save/battle/view tests, README, and `docs/CAMPAIGN_CHARACTER_CONTRACT.md`.
- **Tests added:** Simulation snapshot/restore and deterministic continuation; campaign checkpoint restore and participant mismatch rejection; v8→v9 migration; active-battle save/load round trip; named companion label rendering.
- **Checks:** First Actions run `44707925914` passed syntax but failed in the Node suite because save tests still expected v8. Those expectations were updated and an explicit v8→v9 migration test was added. The latest run is `44708463072` and was in progress at this hand-off; do not claim it passed until rechecked. No browser, Android, browser local-storage, pagehide or offline runtime test has been performed.
- **Known limitations:** Checkpoints are best-effort every five seconds and on page lifecycle events; abrupt process termination between checkpoints can lose the last few seconds. Mid-battle checkpoints are versioned and rejected if participant order or enemy state no longer matches.
- **PR:** #32 merged into `main` as `6cdbe9ff328173f2e9b3677a4d6d394275a19730`. Preserve PR #2 as an isolated prototype reference; its duplicate combat loop remains unsuitable for merge.


### Lantern Run HUD — 20 Nov 2026

- **Status:** Merged into `sidegame/lantern-run` through PR #31 as `fde63bb0f3c0771d8311b5a2e861dffba75507fe`.
- **Change:** Added a visible lantern-light progress meter, accessible remaining-light text and a move counter. Legal movement updates both; hints and blocked moves leave them unchanged; retry resets them.
- **Files:** `side-game/lantern-run/index.html`, UI contract test, fake-DOM interaction test and README.
- **Checks:** Latest side-game workflow run `44708374153` passed; earlier incremental run `44708359933` failed before the updated interaction/contract tests landed. No real browser or Android-device test performed.
- **Next action:** Perform real browser validation when an actual browser environment is available; keep the side-game branch isolated from Iron Crown main.


### Final daily hand-off — 20 Nov 2026 (post-merge)

- **Iron Crown main:** `6cdbe9ff328173f2e9b3677a4d6d394275a19730`. PR #32 adds versioned active-battle serialization/restore, save v9 migration from v5-v8, five-second and page-lifecycle checkpoints, guarded campaign resume, and named companion labels on the battlefield.
- **Iron Crown checks:** Feature run 44708570322 passed syntax and all 11 root Node tests. Main post-merge run 44708845308 passed syntax and all 11 root Node tests. GitHub Pages deployment run 44708845148 succeeded. No actual browser, Android, browser local-storage, pagehide or offline-launch test was performed.
- **Save limitations:** Active battle checkpoints are best-effort every five seconds and on page hide/visibility change. A sudden process termination between checkpoints can lose the most recent few seconds. A checkpoint is rejected if its enemy identity or exact active-party participant order no longer matches.
- **Open work:** PR #2 remains the only open PR, a draft standalone battlefield prototype. It has no review comments and remains 3 commits ahead / 16 behind; preserve it as reference rather than importing its duplicate combat loop. Issue #5 remains open for map/world runtime validation and actionable resource integration. Issue #7 remains open for non-battle loyalty event producers; Chronicle remains deferred.
- **Lantern Run:** PR #30 merged retry/progression behavior into `sidegame/lantern-run` as `f907181dcc3a21ea73e6c839eb32fcec34eb4c94`; PR #31 then added the accessible lantern meter and move counter as `fde63bb0f3c0771d8311b5a2e861dffba75507fe`. Post-merge side-game workflow run 44708669972 passed state, UI-contract and fake-DOM interaction tests. No real browser or Android-device test performed.
- **Next Iron Crown priority:** perform a real browser smoke test of map → recruit → assign party → hostile encounter → move/order/attack/retreat → recovery → save/reload, then verify mobile pointer controls and offline launch. Do not add more combat complexity until this vertical slice is exercised in a real browser.
- **Next Lantern Run priority:** perform a real browser smoke test of movement, hints, HUD updates, retry and three-ruin progression; then address only issues observed.


### Repository reconciliation correction — 20 Nov 2026

- PR #29 (player-controlled campaign battlefield) is merged into `main` as `36ff25a58b06ce6c6c38d847e7837b2ef02bb1fd`.
- PR #30 (Lantern Run retry/progression correction) is merged into `sidegame/lantern-run` as `f907181dcc3a21ea73e6c839eb32fcec34eb4c94`.
- PR #31 (Lantern Run progress HUD) is merged into `sidegame/lantern-run` as `fde63bb0f3c0771d8311b5a2e861dffba75507fe`.
- PR #32 (resumable campaign battles/save v9) and PR #33 (post-merge hand-off) are merged into `main`.
- The only remaining open PR is #2, a draft standalone battlefield prototype. Preserve it; do not merge its duplicate simulation/presentation loop.


### Daily development hand-off — 21 Nov 2026

- **Starting main:** `47b81bfba09817c864443dedb9396d1ce6c59fb3`. Before changes, current main, all branch names, the coordination contract, PR #2, its comments/reviews, Issues #5/#7 and recent Actions runs were inspected.
- **PR #2 reconciliation:** Closed as superseded by the simulation-driven battlefield now integrated on main. The standalone HTML prototype remains on `feature/playable-battlefield-prototype` with its full history; no source files or branch history were deleted. Its duplicate combat loop is not imported.
- **Iron Crown PR #35:** `feature/battle-pause-resume` adds an explicit battlefield pause/resume control and `P` shortcut. Pause stops the animation loop, clears movement input, keeps retreat available, and calls the existing campaign save callback to persist the active battle checkpoint immediately. Resume resets the frame clock. The control exposes `aria-pressed` and disables after resolution. Service-worker shell is v19.
- **Iron Crown validation:** A first run failed because `tests/map-resource-ui.test.js` still expected shell v18; it was updated to v19. Latest Actions runs 44886060224 and 44886071234 passed JavaScript syntax and the complete root Node test suite. No real browser, Android, save/load-in-browser, page-lifecycle or offline-launch test has been performed.
- **Lantern Run PR #36:** Isolated branch `feature/lantern-run-records`, targeting `sidegame/lantern-run`. Adds scoring (remaining light, moves and hints used), a 100-point hint penalty, per-ruin best records with a versioned local-storage schema, graceful session-only fallback when storage is blocked/corrupt, and state/storage/UI/fake-DOM tests. The side-game Actions run was still running at this hand-off; do not claim it passed until rechecked.
- **Next Iron Crown priority:** Real browser smoke test of map → recruit → assign party → battle → pause/resume → retreat/result → recovery → save/reload. After that, address the still-open non-battle loyalty-event producer contract (Issue #7) and actionable resource-gathering contract (Issue #5).
- **Next Lantern Run priority:** Confirm PR #36 CI, then real browser test of score display, local records, hint penalty, all three ruins and blocked-storage fallback. Keep it isolated from main.


### Final daily hand-off — 21 Nov 2026 (post-merge)

- **Iron Crown main:** PR #35 merged as `5dbdc74f21588d38fd927fbbdf224fe4f66e8e85`. The battlefield now has a visible Pause/Resume control and `P` shortcut. Pause cancels the frame loop, clears movement input, leaves retreat available, and immediately invokes the existing campaign save callback to persist the active checkpoint. Resume resets frame timing. No save-schema change was needed; save remains v9. Service-worker shell is v19.
- **Iron Crown checks:** PR head `a899e832b602259a537a58afa5fc88dbc2905dd3` passed JavaScript syntax and the full root Node suite in runs 44886060224 and 44886071234. Post-merge main syntax/regression run 44886158551 passed. The first attempt exposed stale v18 cache expectations in two tests; both were updated to v19 before merge.
- **Pages deployment:** Main run 44886158567 uploaded the `github-pages` artifact successfully, but `actions/deploy-pages@v4` reported that it found zero artifacts. A retry of the failed deploy job also failed at artifact lookup even though the Actions API lists uploaded artifacts for the run. Treat this as an unresolved GitHub Actions/Pages artifact-lookup issue, not a successful deployment. A fresh main push after this documentation hand-off will provide another deployment attempt; if it repeats, investigate Pages/Actions service state and workflow permissions rather than changing game code.
- **PR #2 reconciliation:** Closed as superseded. Its standalone prototype remains intact on `feature/playable-battlefield-prototype`; no branch or source files were deleted. The duplicate combat loop is not merged.
- **Lantern Run:** PR #36 merged into `sidegame/lantern-run` as `8f09a01e26037240b45d41dd4edb2ed0fdd05cef`. It adds a score based on remaining light, moves and hints used; hints remain free in light but cost 100 score points. Per-ruin best scores use a versioned validated local-storage record. Invalid/corrupt/blocked storage falls back to session-only records without blocking play. Run 44886182037 passed syntax, deterministic state tests, progress-store tests, UI contract tests and fake-DOM interaction tests. Two earlier test failures were corrected: hint-feedback expectation and retry resetting the hint penalty.
- **Repository status:** No open PRs. Issues #5 and #7 remain open with 21 Nov updates. Issue #5 tracks real map/mobile/offline validation and the future authoritative resource-stock/gathering contract. Issue #7 tracks non-battle loyalty event producers and campaign-owned replay persistence; Chronicle remains deferred.
- **Not tested:** No actual browser, Android device, browser save/load, pagehide/visibility lifecycle, offline service-worker launch, or real local-storage quota/security behavior was exercised. The fake-DOM tests are not browser tests.
- **Next Iron Crown priority:** Run a real browser smoke test of map → named recruitment → party assignment → hostile encounter → move/order/attack → pause/resume → retreat/result → camp recovery → save/reload. Then implement one non-battle loyalty event producer with campaign-owned event IDs and replay tests; design resource gathering only after the stock/inventory/time contract is explicit.
- **Next Lantern Run priority:** Real browser test of all three ruins, scoring, per-ruin best records, hint penalty, retry reset and blocked-storage fallback. Avoid adding mechanics until this runtime pass is completed.


### Pages retry result — 21 Nov 2026

The fresh main push created by the 21 Nov coordination hand-off succeeded: JavaScript checks run 44886328114 passed, and GitHub Pages deployment run 44886328203 completed successfully. The earlier run 44886158567 failed twice at artifact lookup even though the artifact upload was visible through the Actions API; no workflow or game-code change was required. Treat the earlier failure as transient and retain the standard Pages workflow unless it recurs.


### Daily development hand-off — 22 Nov 2026

- Starting main: 2412c7aacb7d177fd44f1378285e707a31b16fe4. Open PR queue was empty; Issues #5 and #7 were read with their comments. Current main save schema is v9, the service-worker shell is v19, and the previous main JavaScript/Pages workflows both passed.
- Branch: feature/nonbattle-discovery-loyalty.
- Goal: implement the first real non-battle campaign loyalty producer using campaign-owned event IDs and persistent replay protection.
- Implementation: new wilderness discoveries now emit troops:discovery only to the exact named IDs in the active party. The roster monotonic createEventId() sequence supplies identity; trust/morale results are written back to the authoritative roster. Save v10 persists the last 200 resolved campaign event IDs. v5-v9 migrations preserve existing campaign state and default the new ledger to empty. Generic troop groups remain aggregate; no Chronicle dependency is added.
- Files: js/characters/campaign-loyalty-runtime.js, js/core/state.js, js/core/save.js, js/game.js, index.html, sw.js, tests/campaign-loyalty-runtime.test.js, tests/campaign-save.test.js, tests/map-resource-ui.test.js, docs/CAMPAIGN_CHARACTER_CONTRACT.md, docs/DEVELOPMENT_FOUNDATION.md, README.md, and this coordination log.
- Validation plan: JavaScript syntax plus the complete root Node suite through the PR workflow; specifically event identity, active-party-only recipients, rejected/empty recipients, replay in-session, replay after roster/save restoration, and v9-to-v10 migration.
- Limitations: no real browser, Android, browser local-storage, pagehide, offline-launch or gameplay runtime test is performed by this change. Only discovery is wired as a non-battle event producer; payment, protection, promises, training and other event types remain future producers.
- Next Iron Crown priority: verify PR checks and merge only if green. Then perform real-browser vertical-loop testing; after that add further non-battle event producers or define the resource-stock/inventory/time contract for Issue #5.
- Track B — Lantern Run: found a resilience gap: if reading window.localStorage itself throws, the UI set its progress store to null, so it kept playing but lost the promised session-only best record. The next isolated side-game branch will fall back to an in-memory progress store and test the actual UI controller against a throwing storage getter.
- Branch reconciliation: no stale feature branch was merged. The loyalty-adapter branch and older battle/world branches remain historical divergent snapshots. The side game remains on its dedicated sidegame/lantern-run branch; no side-game files are added to Iron Crown main.


### Final post-merge hand-off — 22 Nov 2026

- Iron Crown PR #39: merged into main as 8b1ccb0dd4540166e79e71400104eef1c17fd4dc. Save schema is v10; service-worker shell is v20. A successful new wilderness discovery emits troops:discovery to the exact active named-party IDs, applies loyalty through the existing adapter, writes trust/morale to the authoritative roster and records the campaign event ID in the last-200 replay ledger. The roster's persisted event sequence prevents ID reuse after reload. Empty parties produce no event; generic troops remain aggregate.
- Iron Crown checks: PR workflow run 45002690509 passed JavaScript syntax and all 13 root Node test files. Main post-merge syntax/regression run 45002725788 passed. GitHub Pages deployment 45002725833 succeeded. The first PR run exposed one stale cache-version assertion in tests/battle-view.test.js (v19); it was updated to v20 and both final PR-head checks passed.
- Issue #7: updated with the merged discovery producer and replay/save details. It remains open for additional non-battle producers (payment, protection, promises, training, etc.); Chronicle remains deferred.
- Lantern Run PR #40: merged into sidegame/lantern-run as c2f34f11501502e124cd88d74cd1388030a72ea0. If reading window.localStorage itself throws, the UI now creates an in-memory progress store and retains session best-score feedback. Added write-failure coverage and a fake-DOM interaction test that completes a ruin under a throwing storage getter. PR workflow 45002595819 and post-merge branch workflow 45002696360 passed all side-game checks.
- Repository status: no open pull requests. Issues #5 and #7 remain open. Historical battle, loyalty, map and side-game branches were compared against their current targets; divergent snapshots were preserved rather than force-merged or deleted.
- Not tested: no real browser, Android device, actual local-storage quota/security environment, pagehide/visibility lifecycle, or offline-launch gameplay test was performed. The side-game UI test uses a simulated DOM.
- Next Iron Crown priority: real-browser validation of roam → discover → active-party loyalty → battle → pause/resume → retreat/result → camp recovery → save/reload. Then add the next campaign loyalty producers and define the authoritative resource-stock/inventory/time contract for Issue #5.
- Next Lantern Run priority: real-browser testing of all three ruins, scoring, retry, hints, personal records and blocked-storage fallback. Avoid adding new mechanics until that runtime pass is completed.


### Camp companion training — 23 Nov 2026 (feature branch)

- **Status:** Merged into `main` through PR #41 as `d8ef29fc2f2c06778dc5a04618468a60cc284b6f`.
- **Starting main:** `5040b2d1375fbb03280e08f8e3e596e1df29c959`. Open PR queue was empty; Issues #5/#7 and their comments, recent commits, current main, branch inventory and relevant historical branch comparisons were inspected.
- **Goal:** Add one real camp action that produces the already-supported `troops:training` loyalty event without introducing another save schema or treating generic soldiers as named characters.
- **Implementation:** The Company panel exposes Camp training. It is available only while camped, not travelling or in battle, with at least one valid active named character and 2 supplies. A successful action emits one campaign-owned training event to the exact active-party IDs, spends 2 supplies and advances campaign time by 60 minutes with day rollover. Rejected or duplicate loyalty results do not consume resources.
- **Files:** `js/characters/campaign-training.js`, `js/game.js`, `index.html`, `sw.js`, `tests/campaign-training.test.js`, `tests/campaign-training-ui.test.js`, `tests/campaign-loyalty-runtime.test.js`, cache assertions, README, development foundation and campaign character contract.
- **Compatibility:** Save remains v10; the existing roster event sequence and bounded `resolvedCampaignEventIds` ledger persist the event. Generic troops remain aggregate. Service-worker shell advances to v21.
- **Validation:** PR workflow run `45148516228` passed JavaScript syntax and all root Node test files. Main post-merge run `45148789032` passed; Pages deployment `45148789173` succeeded. The unit test covers camp/travel/battle/party/supply guards, exact participant IDs, loyalty failure, supply cost and midnight rollover; runtime regression covers motivation effects and replay after roster restoration.
- **Known limitations:** Training currently changes trust/morale only; it does not yet grant combat skills or equipment bonuses. No real browser, Android, local-save or offline-launch test is performed in this session.
- **Branch reconciliation:** `fix/camp-recovery-for-companions` is 7 commits ahead / 28 behind and touches battle/save-adjacent files; `feature/campaign-battle-outcomes` is 24 ahead / 29 behind across shared campaign contracts; `feature/battle-core` is 12 ahead / 41 behind and contains an earlier simulation snapshot. These divergent historical branches are preserved, not merged. On Lantern Run, `sidegame/lantern-run-storage-fallback` is an ancestor of the current side-game branch; `sidegame/lantern-run-hints` is 6 ahead / 18 behind and remains a divergent historical snapshot.
- **Next:** Run real-browser validation of the connected map → recruit → party → camp training/discovery → battle → recovery → save/reload loop when a browser runtime is available. Issue #5's resource stock/gathering contract remains deferred until the authoritative inventory/time ownership is defined.


### Final post-merge hand-off — 23 Nov 2026

- **Iron Crown main:** PR #41 merged as `d8ef29fc2f2c06778dc5a04618468a60cc284b6f`. The Company panel now offers camp training for the exact active named party. It requires camp, no travel or active battle, at least one valid active character and 2 supplies; a successful action emits `troops:training`, spends 2 supplies and advances campaign time by 60 minutes with day rollover. The existing loyalty runtime updates trust/morale and the save-v10 campaign event ledger prevents replay. No save-version change; service-worker shell is v21.
- **Iron Crown validation:** PR checks run `45148516228` passed JavaScript syntax and all root Node test files, including the new training service and UI-contract tests plus loyalty training/replay coverage. Main post-merge run `45148789032` passed. GitHub Pages deployment `45148789173` completed successfully. The PR's earlier per-commit push runs also completed; one early run failed while the partial branch was still being assembled, but the final PR run and main run both passed.
- **Lantern Run:** PR #42 merged into `sidegame/lantern-run` as `729d7357b1bdf58781858b58f96cabfe22d77945`. The misleading “Hint · free” label now says “Hint · −100 score”; the accessible label and opening copy disclose the 100-point penalty while clarifying that no lantern light is consumed. The interaction test asserts that cost is visible before the hint is used. PR run `45148628150` and post-merge run `45148797050` passed all six side-game check stages.
- **Repository status:** No open pull requests. Issue #7 remains open for payment, protection, promise and other non-battle producers; Issue #5 remains open for real map/mobile/offline validation and an authoritative resource-stock/inventory/time contract. No actionable gathering or stock mutation was added.
- **Historical branches:** The camp-recovery, battle-outcome and battle-core branches remain divergent historical snapshots and were not force-merged. The older Lantern Run hints branch is also divergent; the storage-fallback branch is an ancestor of the current side-game branch. All were preserved.
- **Not tested:** No real browser, Android device, actual browser local-storage, page lifecycle or offline-launch gameplay test was performed. The new training unit and UI tests run under Node; Lantern Run UI interaction remains fake-DOM.
- **Next Iron Crown priority:** Real-browser smoke test of map → recruit → party → camp training/discovery → battle → recovery → save/reload. Then add one further non-battle loyalty producer (payment or protection) only when an actual successful campaign action exists to emit it. Keep Issue #5's resource contract separate until inventory/time ownership is defined.
- **Next Lantern Run priority:** Real browser test of all three ruins, scoring, hints, retry and personal records. No further mechanics until that runtime pass is performed.


### 24 Nov 2026 — companion pay, travel controls and browser validation

#### Track A — Iron Crown

- **Main:** `84d32665d2eb89b1d772734d1299636c48773a1e`.
- **PR #43 merged:** Daily companion pay; merge commit `62b972e7122889f5dda4914e623beaac0257f21e`.
- **PR #45 merged:** Refresh Camp/Rest/Training/Payment controls immediately after settlement or off-road travel begins; merge commit `c369d6257a3877aef32d73194b6419f02b84e4b5`.
- **PR #46 merged:** Restore those controls after travel arrival and cancellation, with encounter processing before refresh so an active battle still keeps actions disabled; merge commit `75129c232e24be8c895597a8c03d6313c65cdbca`.
- **PR #48 merged:** Added a real Chromium smoke test and CI-only Playwright installation; merge commit `84d32665d2eb89b1d772734d1299636c48773a1e`.
- **Campaign state:** Save v11 persists `lastCompanionPayDay`. Daily wages cost 5 gold per active named companion, once per campaign day, and emit the existing `troops:paid` event. Generic troops remain aggregate. No new loyalty ledger or Chronicle dependency.
- **Travel controls:** Shared camp actions refresh on travel start, arrival and cancellation. The payment/training services remain authoritative guards.
- **Real-browser validation:** Chromium workflow `45357066858` passed on the PR branch and main workflow `45357252463` passed after merge. The test loads a v11 save at Kingsbridge, recruits Mara Venn through the settlement UI, assigns her to the active party, pays daily wages, establishes camp, trains her, and verifies loyalty, gold, supplies, campaign time, party membership and the paid-day guard after a real browser reload. No uncaught page errors were reported.
- **Test-harness correction:** The first browser run re-seeded the original save on every reload because the init script ran on navigation. A sessionStorage one-time guard fixed the harness; the game save/load path then passed.
- **Deployment:** Main JavaScript + Chromium checks passed. GitHub Pages deployment for main commit `84d3266` succeeded after retry (`45357252446`); the first attempt hit a transient artifact-metadata lookup failure. The successful retry deployed the merged main state.
- **Issue #7:** Updated to record live producers (discovery, training, daily pay, battle victory/defeat) and remaining event types. Protection, abandonment, promises, unpaid wages, reckless orders, safe retreat and avenged events remain deferred until real gameplay actions exist.
- **Issue #5:** Still open. Resource-site data remains informational; authoritative resource stock, gathering, inventory quantities and campaign-time contract are not yet integrated.
- **Not tested:** No physical Android device or offline-launch test. The first Iron Crown browser smoke does not yet cover travel, hostile encounters, battle orders, retreat, casualties or camp recovery.

#### Track B — Lantern Run

- **Isolated branch:** `sidegame/lantern-run`, current commit `544987bbd64166f85e18c581589d3136ea95849c`.
- **PR #44 merged into the side-game branch only:** Playwright/Chromium smoke coverage, narrow-viewport box sizing and browser-storage fallback checks.
- **Real browser validation passed:** Merged-branch push workflow `45355757587` passed; final PR branch runs `45355575021` and `45355584445` also passed.
- **Verified in Chromium:** Keyboard movement, blocked movement, hints, all three ruin routes, trap retry, score calculation, browser localStorage persistence across reload, 320px viewport without horizontal overflow, and session-only fallback when the localStorage getter throws.
- **Limitations:** No physical Android device test. Playwright is installed only in CI; game runtime remains dependency-free.

#### Repository reconciliation and next priorities

- PRs #43–#48 are merged (PR #44 into the isolated side-game branch); historical feature branches remain preserved.
- No historical divergent battle, roster, recovery or map branch was force-merged or deleted.
- **Iron Crown next:** Extend the real-browser suite to travel start/arrival/cancellation, hostile encounter, battle pause/orders/retreat, outcome application and camp recovery. Then define Issue #5's resource-stock/inventory/time contract.
- **Lantern Run next:** Keep mechanics stable; validate on a physical mobile device when available and fix only observed defects.


### 24 Nov 2026 — expanded campaign browser smoke and Lantern Run touch emulation

#### Track A — Iron Crown

- **Stable main baseline:** `911bfbcb8fe0497d8504c3427e9aca726d0387f0` (PR #49 merged the 24 Nov browser-validation hand-off).
- **PR #51:** `test/iron-crown-battle-browser-smoke`, latest test commit `987e9250fdf6ca6f6ed43d1100a6183d6438f8a8`. Test-only; no campaign runtime, save schema, battle simulation or production dependency changed.
- **Real Chromium coverage added:** settlement travel start/cancel/arrival and camp-control refresh; off-road travel into Redvale Raiders; actual campaign battle opening; pause/checkpoint; reload and restoration of the same encounter; Hold order; retreat; exactly-once resolved-battle ledger; enemy remains undefeated on the map; and two-hour camp recovery/reassignment in a separate context seeded with a valid `recovering` companion.
- **Validation:** PR workflow `45359416889` passed JavaScript syntax, all 17 root Node regression files, Playwright/Chromium installation and the expanded real-Chromium smoke test. The first attempt failed because Playwright clicked the centre of the SVG group bounding box (an unpainted gap); the test now clicks the visible marker circle. The corrected run passed.
- **Recovery-test boundary:** The browser recovery case seeds a character already in `recovering` status. It validates the real camp-rest recovery action and reassignment, but does not yet produce a casualty through a live battle. The battle path currently tests pause/resume, order and retreat, not a full victory/casualty outcome.
- **Not tested:** Physical Android device, offline service-worker launch, live battle casualty creation/recovery, or the resource-site inspection panel in a real browser.
- **PR #51:** Merged into `main` as `dda893b1eb1c53739e866ad900fd501325512165` after final PR workflow `45359599731` passed. Main post-merge workflow `45359885595` passed JavaScript syntax, all 17 root Node test files and the expanded Chromium smoke test; Pages deployment `45359885603` succeeded.
- **Next:** After merging this test coverage, extend the browser path to a deterministic live battle outcome/casualty where feasible, then test the resource-site panel. Keep Issue #5's stock/inventory/time contract separate; resource sites remain informational.

#### Track B — Lantern Run

- **PR #50 merged into the isolated `sidegame/lantern-run` branch** as `7146cea812fe5a4b8d14429feb3feaf83e3dbea5`; the source branch `test/lantern-run-touch-smoke` is preserved.
- **Touch-emulated browser coverage:** Playwright Chromium uses a 320×720 mobile-emulated context with touch input. It verifies `navigator.maxTouchPoints`, tap movement, tap hint, visible 100-point penalty, tap restart, no horizontal overflow and no uncaught page errors.
- **Validation:** PR/post-merge workflow `45358492276` passed all deterministic/UI checks and real Chromium touch emulation. The follow-up development-log commit `de099ae4f73a50f26563c194d8d44850fa25d1d9` also passed workflow `45358724404`.
- **Not tested:** Physical Android device. Emulation is not a device test.
- **Next:** Keep mechanics frozen; arrange physical-device validation when available and fix only observed issues.

#### Repository reconciliation

- PR #49 merged to `main`; PR #50 merged only to `sidegame/lantern-run`; PR #51 is the only currently open PR.
- Historical battle, recovery, travel and browser-test branches remain preserved. The older travel-control and browser-validation snapshots are not force-merged over current main/side-game contracts.
- Issues #5 and #7 remain open. Issue #7 now has real Chromium coverage for the campaign subset above; remaining loyalty producers still require real gameplay actions. Issue #5 still owns the future map-side resource presentation work, while authoritative stock/gathering/inventory/time rules remain unimplemented.


### 25 Nov 2026 — finite resource gathering vertical slice

#### Track A — Iron Crown

- **Baseline:** `main` at `28014286064b0cff86f8b5df265ddc6103749bd2`; GitHub's open-PR endpoint returned no open pull requests at session start. Issues #5 and #7 remain open.
- **PR #53:** merged into `main` on 25 Nov 2026 as `a2d4980a0440322bf15a28a59e23fd4e17c7dc97`. The feature branch `feature/campaign-resource-gathering-2026-11-25` is preserved.
- **Goal:** Turn the existing 12-site map catalogue into an actionable gathering loop without replacing the map, equipment inventory, supplies or troop accounting.
- **Implementation:** Added `campaign-time.js` and `campaign-resources.js`. Gathering is limited to 3 units, one campaign hour, 45 map units and 99 carried units per material. The trade yard is non-gatherable. The resource panel offers travel-to-site and gather controls; travel uses existing off-road movement and encounter processing.
- **Save:** v12 persists per-site stock and raw materials; v11 and older saves initialise stock from immutable availability and empty carried materials. Existing save key and character/battle/payment fields remain intact. Service-worker shell cache v23 precaches both modules.
- **Files:** new core time/resource modules, state/save/training integration, game UI, shell cache, migration/service/browser tests and `docs/CAMPAIGN_RESOURCE_CONTRACT.md`.
- **Validation:** PR workflows `45575950714` and `45575958702` passed syntax, the complete Node regression suite and the real Chromium campaign smoke test. Post-merge main workflow `45576133203` passed the same suite; GitHub Pages deployment `45576133133` succeeded. Chromium verified travel to Kingsbridge Fishery, marker keyboard activation, gathering, exact one-hour advancement, save/reload and persisted stock/materials. No physical Android or offline-launch claim.
- **Known limits:** No stock regeneration, trade, crafting, production chains, carrying weight or resource-driven quests. `feature/demo-world-resources` remains divergent (31 ahead / 71 behind at inspection) and overlaps shared map files; its panel work is represented on main, so no force-merge. The separate reconciliation branch is also divergent (9 ahead / 65 behind) and preserved.
- **Next:** Connect gathered raw materials to one narrowly scoped settlement transaction (storage or sale) only after defining its authoritative stock/economy contract. Physical Android and offline service-worker checks remain release gates.

#### Track B — Lantern Run

- **Baseline:** `sidegame/lantern-run` at `de099ae4f73a50f26563c194d8d44850fa25d1d9`; three deterministic ruins, scoring, personal records, desktop Chromium and touch-emulated Chromium checks are present.
- **PR #54:** merged into `sidegame/lantern-run` as `fd30962fd242c1c22ec612f0b56af5d0b3ed0049`; development-log follow-up commit `eb3400f4c365d76786571431f531ebcc7a55af0d` records the result.
- **Goal:** Make the board itself keyboard-focusable so arrow-key movement is discoverable and usable without relying on the page body receiving key events.
- **Change:** The grid is focusable, advertises arrow-key shortcuts, associates the live status region and has a visible focus outline. Real Chromium now focuses the board and verifies blocked and successful arrow-key movement. No puzzle rules or scoring changed.
- **Validation:** PR/push Chromium workflows `45575598204` and `45575611730` passed; the post-merge branch workflow `45575736964` and documentation workflow `45575852868` also passed. Physical Android testing remains outstanding; touch emulation is not a physical-device test.


### Session close — 25 Nov 2026

- Iron Crown main: `a2d4980a0440322bf15a28a59e23fd4e17c7dc97`; PR #53 merged; JavaScript/Node/Chromium workflow `45576133203` passed; Pages deployment `45576133133` passed.
- Lantern Run isolated branch: `eb3400f4c365d76786571431f531ebcc7a55af0d`; PR #54 merged into `sidegame/lantern-run`; deterministic, storage, UI, interaction and real Chromium keyboard-focus checks passed.
- Issues #5 and #7 remain open. No open feature pull requests remain. Historical divergent branches were preserved; none was force-merged or deleted.
- Not tested: physical Android devices, actual offline launch/cache recovery, and a live battle casualty followed by camp recovery. These remain explicit validation work, not assumed successes.


### 26 Nov 2026 — offline shell verification and Lantern Run expansion

#### Track A — Iron Crown

- **Baseline:** `main` at `1fadcd099f9dcd2265db358561fd2757075a0d77` after PR #58. Issues #5 and #7 remain open. No ready-for-review feature PR was open at the start of this session.
- **PR #58:** merged into `main` as `1fadcd099f9dcd2265db358561fd2757075a0d77`. The change is test-only; no runtime service-worker code, save schema or production dependency changed.
- **Offline validation:** the Playwright smoke test now creates a separate context with service workers enabled, waits for the campaign worker to become active and control the page, disables network access, reloads, and verifies that the cached campaign shell renders the map and campaign clock without uncaught page errors.
- **Validation:** PR push workflow `45784624565` and PR workflow `45784634249` passed JavaScript syntax, all root Node regression files and the real Chromium smoke suite including offline reload. Main post-merge JavaScript workflow `45784863173` passed, and Pages deployment `45784863679` also completed successfully.
- **Deferred proposal:** PR #56 remains draft and unmerged; its branch is preserved. No runtime changes from that proposal are present on `main`.
- **Not tested:** physical Android device, offline launch on a physical device, and browser storage/cache behaviour after an actual browser restart.
- **Next:** define a narrow settlement storehouse/provisioning contract for the existing raw-material inventory before implementing sale, crafting or production. Keep the current finite-stock and save-v12 contract authoritative.

#### Track B — Lantern Run

- **Baseline:** `sidegame/lantern-run` at `d0b9cb7feb8522620326d0cb0a4c1df650f77092`.
- **PR #57:** squash-merged into the isolated side-game branch as `d0b9cb7feb8522620326d0cb0a4c1df650f77092`.
- **Gameplay change:** added the fourth deterministic 5×5 ruin, **Gilded Observatory**, with a verified eight-move safe route. Movement, hint behaviour, scoring and retry rules remain unchanged.
- **Progress compatibility:** the progress store remains schema v1. Existing three-entry best-score arrays are accepted and extended with an empty fourth slot, preserving all previous records.
- **Validation:** PR workflow `45783761770` and post-merge side-game workflow `45784568127` passed state, progress migration, UI contract, storage fallback, fake-DOM interaction and real Chromium tests. The browser suite completes all four ruins, checks each best score and verifies wraparound to the first.
- **Not tested:** physical Android device and offline service-worker behaviour.
- **Next:** keep mechanics stable and prioritise physical-device validation when hardware is available; avoid adding content until any observed usability defects are resolved.

#### Branch and PR reconciliation

- At the start of this run, the open-PR search returned no open proposals. PR #56 was created as a test-only proposal and deliberately left in draft; PR #58 was merged to `main`; PR #57 was merged only to `sidegame/lantern-run`.
- The historical battle, battle-outcome, resumable-battle, companion-recovery, travel-refresh and older resource-map branches remain divergent from current `main`. Their diffs overlap shared files such as `js/game.js`, campaign state/save modules, battle modules, map data and tests. They are preserved; none was force-merged or deleted.
- The older resource-gathering branch `feature/campaign-resource-gathering-2026-11-25` remains 7 commits ahead / 2 behind at the inspected comparison point, but its resource implementation is represented on `main`; its remaining differences overlap the integrated contract and are not merged wholesale.
- No save-version change or runtime dependency was introduced in this session.

#### Session close

- Iron Crown main: `1fadcd099f9dcd2265db358561fd2757075a0d77`; PR #58 merged; JavaScript/Node/Chromium/offline reload checks passed; Pages deployment pending confirmation.
- Lantern Run isolated branch: `d0b9cb7feb8522620326d0cb0a4c1df650f77092`; PR #57 merged; four-ruin state, progress, UI and real Chromium checks passed.
- Issues #5 and #7 remain open. PR #56 remains draft. No historical branch was force-merged or deleted.


### 27 Nov 2026 — live casualty regression and Lantern Run level identity

#### Track A — Iron Crown

- **Baseline:** `main` at `90beca0cdd1d2885f6d0a2b509813f4bc3dcbe1e` after PR #56. Save version remains v12. Issues #5 and #7 remain open.
- **PR #56:** the draft test branch was 3 commits ahead / 2 behind current main after the 26 Nov offline-shell and hand-off commits. Its diff contained only the new `tests/campaign-battle-casualty.test.js`. The branch was reconciled without force by creating a two-parent merge commit that retained the test branch's content and incorporated current main, then fast-forwarding the branch ref. The PR became clean, was marked ready and squash-merged as `90beca0cdd1d2885f6d0a2b509813f4bc3dcbe1e`.
- **Regression coverage:** the deterministic Node/VM test runs the existing battle simulation and campaign battle adapter to a terminal defeat; checks the exact named companion casualty, `recovering` status, active-party removal, resolved-battle ledger, exactly-once save/result handling, duplicate replay rejection, roster/state snapshot restoration, camp recovery and party reassignment.
- **Validation:** reconciled PR-head workflows `45969720102` and `45969726679` passed syntax, focused/root Node tests and the existing real Chromium campaign smoke. Main Main JavaScript workflow `45969879940` passed after merge; Pages deployment `45969879928` also succeeded for `90beca0cdd1d2885f6d0a2b509813f4bc3dcbe1e`.
- **Boundary:** this is a deterministic Node/VM campaign integration regression, not a real-browser live casualty test. The existing Chromium path still covers travel, hostile encounter, battle pause/checkpoint/reload, Hold, retreat, exactly-once result handling and camp recovery from a separately seeded recovering character. A live battle casualty in Chromium, physical Android, and actual browser-restart/cache recovery on a device remain unverified.
- **Next:** extend the Chromium path to create a casualty through the live campaign battle, reload the persisted result, recover at camp and reassign. Keep settlement provisioning separate: first define a single authoritative storehouse transaction over existing raw materials; do not introduce a second inventory or premature market/crafting systems.

#### Track B — Lantern Run

- **Baseline:** `sidegame/lantern-run` at `d0b9cb7feb8522620326d0cb0a4c1df650f77092`; four deterministic 5×5 ruins, score records, keyboard/touch controls and desktop/touch-emulated Chromium coverage.
- **PR #60:** merged into `sidegame/lantern-run` as `87847e7914a1b86afb54db1f6215c542e01b46d3`. The UI now displays the selected ruin's name from `LanternRunState.levelName`, updating only when progression changes levels. UI-contract, fake-DOM and Chromium assertions cover all four names, retry stability and fourth-to-first wraparound. README's stale “three routes” reference is corrected.
- **Feature branch head:** `4893100a424bf8f738e54bd002bc3f417d2fb8e3`. PR workflow `45969900226` passed all syntax, deterministic state, progress, UI contract, storage fallback, fake-DOM interaction and real Chromium smoke steps. Post-merge branch workflow `45970058666` passed the full Lantern Run syntax, deterministic state, progress, UI, storage fallback, fake-DOM interaction and real Chromium smoke suite on side-game commit `87847e7914a1b86afb54db1f6215c542e01b46d3`.
- **Scope:** no puzzle layouts, movement rules, hint costs, scoring, progress schema or runtime dependencies changed. Physical Android and offline service-worker behaviour remain unverified.

#### Repository reconciliation and session close

- PR #56 and PR #60 are merged. PR #61 is the current documentation-only pull request into main. Issues #5 and #7 remain open; their bodies and comments now record the current save-v12/resource baseline and live-casualty test boundary.
- PR #56's old draft state is superseded by the merged test. The reconciliation merge commit on its feature branch is `9ac36dbe6cb5491ca00c300f1f2825b7973e2f26`; the squash merge on main is `90beca0cdd1d2885f6d0a2b509813f4bc3dcbe1e`.
- Historical battle, recovery, travel and resource branches remain preserved. No force-merge or destructive branch deletion was performed.
- Current release limits: no physical Android-device validation; no browser-restart offline cache test; live battle casualty recovery is not yet covered in Chromium. Do not describe these as completed.


### 28 Nov 2026 — Chromium casualty/recovery and Lantern Run tap-to-move

#### Track A — Iron Crown

- **Baseline:** `main` at `4c4af5fcb204fa3a06d53a1f0905968e0d8ffa0b`; save schema v12. No open PRs at session start. Issues #5 and #7 remain open.
- **PR #62:** `feature/campaign-live-casualty-browser-2026-11-28` adds a dedicated browser fixture and extends `tests/browser-smoke.js`. Chromium loads the actual battle simulation, campaign battle adapter, roster and party modules; it runs the deterministic defeat with one named companion and no aggregate foot troops; checks the exact casualty, recovering status, active-party removal, resolved-result ledger, cleared checkpoint and exactly-once save/replay; reloads the fixture to verify localStorage persistence; then opens the real campaign UI, rests for two hours and reassigns the recovered companion.
- **Test boundary:** the casualty fixture invokes the actual campaign battle controller directly in Chromium rather than opening that specific casualty battle through the map encounter UI. The separate campaign browser path continues to cover map encounter opening, checkpoint/reload, Hold, retreat and exactly-once retreat handling. This is real Chromium module + localStorage + campaign-UI integration, not physical-device testing.
- **Documentation correction:** README's stale save-v10 / informational-resource wording is corrected to the verified save-v12 finite-stock/gathering baseline. The browser test section now distinguishes the direct-controller casualty fixture from the map-encounter UI path.
- **Initial test failure and correction:** the first attempt wrote the fixture's campaign state into localStorage from the running game page, whose `pagehide` handler then saved that page's separate in-memory state during reload. The test now uses an isolated fixture page with no game pagehide listener, reloads it to verify the saved result, and only then navigates to the campaign UI for recovery/reassignment. No production workaround was added.
- **Validation:** final PR-head workflow `46125003922` and push workflow `46124998588` passed JavaScript syntax, every Node regression file and the full real Chromium campaign smoke test, including casualty/reload/recovery/reassignment. PR #62 merged into `main` as `db45bcfb8c16362bdb23432250d6291771499bbc`; post-merge main JavaScript workflow `46125092445` passed and Pages deployment `46125092404` passed. Earlier attempts `46124653048`, `46124712665` and `46124800269` failed on superseded fixture revisions; the isolated fixture passed. No production gameplay code or save schema changed.
- **Next:** the casualty regression is now a release gate. Return to Issue #5's reviewed storehouse/provisioning contract; do not add a second inventory or premature market/crafting system.

#### Track B — Lantern Run

- **Baseline:** isolated `sidegame/lantern-run` at `87847e7914a1b86afb54db1f6215c542e01b46d3`, four named deterministic ruins.
- **PR #63:** `sidegame/lantern-run-tap-to-move-2026-11-28` adds direct tap-to-move for orthogonally adjacent tiles. Non-adjacent taps announce the rule without consuming a move or lantern light; valid taps delegate to the existing state-module movement path. Cell coordinates are exposed for stable tests, and touch manipulation is enabled.
- **Regression:** fake-DOM tests cover rejected non-adjacent taps, valid one-cell movement, light consumption and restart. The real Chromium touch-emulation test taps both an invalid distant tile and a valid adjacent tile, then confirms the existing directional-button path still works.
- **Scope:** no level layouts, hazards, score rules, hint cost, progress schema or runtime dependencies changed. Physical Android testing remains outstanding.
- **Validation:** final PR-head workflow `46124831434` and push workflow `46124828859` passed syntax, state, progress, UI contract, storage fallback, fake-DOM and real Chromium touch-emulation checks. PR #63 merged into `sidegame/lantern-run` as `39872aa0956438c47ee8302d800dbd3e960fe602`; post-merge gameplay workflow `46124917113` and documentation push `46124930837` passed.

#### Branch reconciliation and hand-off

- The historical `feature/campaign-casualty-recovery-verification-2026-11-26` branch remains 4 commits ahead / 2 behind and contains only the already-merged Node casualty regression file; preserve it rather than merging a duplicate.
- `feature/campaign-resource-gathering-2026-11-25` remains 7 ahead / 6 behind and overlaps current resource/time/save/UI/tests. `feature/demo-world-resources` remains 31 ahead / 77 behind; `feature/demo-world-resource-reconciliation` remains 9 ahead / 71 behind. These map branches overlap shared world/game/UI/service-worker files and remain preserved, not force-merged.
- The old Lantern Run fourth-ruin and level-name proposal branches remain divergent because their changes were squash-merged into the isolated base; their remaining diffs are documentation/test snapshots, not a reason to merge stale branches wholesale.
- No destructive branch cleanup or force-push was performed.


### 28 Nov 2026 — Pages artifact hardening and final hand-off

- **Iron Crown main:** PR #62 merged as `db45bcfb8c16362bdb23432250d6291771499bbc`. Its final PR-head Chromium/Node workflow `46125003922` and push workflow `46124998588` passed; post-merge main JavaScript workflow `46125092445` passed; Pages deployment `46125092404` passed.
- **Test fixture publication safety:** PR #62 initially placed its deterministic browser fixture under `tests/`. The Pages workflow uploads repository root and the Pages artifact action excludes `.github` but not `tests/`; therefore the fixture could have been published and, if visited, written its synthetic campaign to the game's origin-scoped save key. The follow-up branch `fix/campaign-casualty-fixture-private-2026-11-28` moves it to `.github/test-fixtures/campaign-battle-casualty.html`, updates the Chromium test path and documents the exclusion. This is test/deployment hygiene only; no production game code or save schema changes.
- **Lantern Run:** PR #63 merged into the isolated branch as `39872aa0956438c47ee8302d800dbd3e960fe602`; post-merge workflow `46124917113` and development-log push `46124930837` passed. Latest isolated branch commit is `8393a47a5d48cfc7cb97770a675ee351daab4203`. Direct adjacent-tile taps are now covered by fake-DOM and Chromium touch-emulation tests; no physical Android test is claimed.
- **Issue #7:** the real Chromium controller-driven casualty → reload → camp recovery → reassignment acceptance item is now checked. The fixture is explicit about not opening that casualty battle through the map encounter UI; the map encounter/retreat path remains separately covered.
- **Issue #5:** added a design-only settlement storehouse proposal. It keeps `campaign-resources.js` as the single quantity writer, proposes per-town/castle stores with 120 aggregate capacity, 10-unit transfers and 30 campaign minutes per successful transfer, and specifies v12→v13 migration plus zero-mutation rejection tests. Nothing from this proposal is implemented yet; review the contract before coding it.
- **PR #64:** fixture-publication hardening merged as `28645be8cb0f511cb49ee60dd1ae8032180ac1d3`. The first hidden-fixture attempt (`46125280396`) failed because moving the HTML changed the relative script paths; changing them from `../js/` to `../../js/` fixed the fixture. Final PR-head JavaScript/Chromium workflow `46125355232` passed. The fixture now lives under `.github/test-fixtures`, which the Pages artifact action excludes; post-merge main JavaScript workflow `46125423959` and Pages deployment `46125423956` both passed.
- **Baseline for this hand-off:** `main` was `28645be8cb0f511cb49ee60dd1ae8032180ac1d3` before this documentation-only PR; isolated `sidegame/lantern-run` is `8393a47a5d48cfc7cb97770a675ee351daab4203`. After PR #65 closes, no open PRs remain; Issues #5 and #7 remain open. No historical feature branch was force-merged or deleted.
- **Next:** implement the Issue #5 storehouse vertical slice only after its proposed contract is reviewed; retain `campaign-resources.js` as the sole quantity writer and test v12→v13 migration, atomic rejection and browser persistence.



### 29 Nov 2026 — settlement storehouse vertical slice

- **Baseline:** main at f0eb2a8ce011298b189467a4674482681e904464; no open PRs at session start; Issues #5 and #7 remain open. The isolated Lantern Run branch was 8393a47a5d48cfc7cb97770a675ee351daab4203.
- **Track A branch:** feature/campaign-settlement-storehouses-2026-11-29, based directly on current main; no other branch was overwritten.
- **Implementation:** extend js/core/campaign-resources.js as the single writer/sanitiser for finite site stock, carried raw materials and independent town/castle storehouses. Each store has 120 aggregate capacity; each deposit/withdraw action moves one material in an integer quantity of 1–10 and costs 30 campaign minutes. Location, free-roam, travel, battle, source quantity, carried cap and destination capacity are validated before mutation. Rejected transfers leave quantities and time unchanged.
- **State/save:** js/core/state.js initialises stores only for the seven known towns/castles. Save schema advances v12→v13; old saves receive empty stores while retaining existing carried materials, site stock, roster, party, battle checkpoint and replay ledgers. Sanitisation removes unknown settlement/material IDs, excludes villages and enforces aggregate capacity in deterministic material-key order.
- **UI:** the existing settlement activities panel exposes a storehouse section only at towns/castles, showing carried/stored quantities and capacity with a material selector and bounded amount field. No second inventory, gold price, crafting, production or siege supply system was added.
- **Files:** js/core/campaign-resources.js, js/core/state.js, js/core/save.js, js/game.js, index.html, styles/main.css, sw.js, tests/campaign-storehouse.test.js, tests/campaign-save.test.js, tests/browser-smoke.js, README.md, docs/CAMPAIGN_RESOURCE_CONTRACT.md, docs/DEVELOPMENT_FOUNDATION.md.
- **Validation:** Node tests cover eligibility, independent stores, round-trip, amount/capacity limits, travel/free-roam/battle rejection, no-mutation failure, time-service rejection, midnight rollover and malformed-store sanitisation. Save tests cover v5–v12 migration, v12 store migration and newer-save protection. Real Chromium smoke covers v12→v13, deposit, withdraw, exact 30-minute costs, rejected actions, reload and persisted UI values. PR workflow 46245278852 and feature push workflow 46245274753 passed syntax, all root Node tests and Chromium smoke.
- **PWA:** service-worker cache advanced from v23 to v24; all modified runtime modules are already in the app-shell list.
- **Scope limits:** no physical Android test; no cold browser-restart/offline cache test. The storehouse is a storage/transfer loop only; resource consumption by quests, settlement building or production remains future work.
- **Merge:** PR #66 merged into main as 4989795e171f89b77912ab15668abbf284911648. Post-merge main JavaScript/Node/Chromium workflow 46245436088 passed and Pages deployment 46245436128 succeeded. Issue #5 now records the implemented storehouse contract and remaining map/mobile release criteria.
- **Next:** connect stored materials to one small campaign objective without adding a parallel inventory; separately complete the map-triggered casualty browser path and narrow-screen/Android release validation. Preserve all divergent historical branches.


### 29 Nov 2026 — final two-track hand-off

- **Iron Crown main:** 4989795e171f89b77912ab15668abbf284911648. PR #66 merged the settlement storehouse vertical slice. Save schema v13; service-worker cache v24. PR workflow 46245278852 and branch push workflow 46245274753 passed JavaScript syntax, all root Node tests and real Chromium campaign smoke. Post-merge main workflow 46245436088 passed; Pages deployment 46245436128 succeeded.
- **Storehouse browser evidence:** a v12 campaign was loaded, migrated to v13, opened at Kingsbridge, deposited 5 grain (08:00→08:30), withdrew 2 (08:30→09:00), rejected an over-limit deposit and over-stock withdrawal without time/material mutation, reloaded and verified 7 carried / 3 stored. The Node suite additionally verifies seven eligible town/castle stores, village/unknown rejection, settlement isolation, aggregate capacity, carried cap, travel/free-roam/battle gates, time-service failure and day rollover.
- **Initial CI corrections:** the first runs correctly exposed stale v12/v23 assertions in existing payment/training/map/PWA tests. Those contracts were updated to save v13/cache v24; the final PR and post-merge runs above passed. No runtime regression remains known from those initial failures.
- **Issue #5:** updated to v13 baseline. Storehouse contract and Node/Chromium acceptance items are checked; map marker hierarchy, route/region landmarks, desktop/narrow-mobile layout, physical Android and cold offline browser-restart checks remain open.
- **Track B — Lantern Run:** PR #67 merged into isolated sidegame/lantern-run as f48dfa0ff475f1e92049432e27f4463c8b9f5da2. It adds an accessible 0/4→4/4 expedition summary and combined best score derived from the existing per-ruin best-score store; no new storage schema or dependency. PR workflow 46245056695 and feature push workflow 46244992299 passed deterministic, progress, UI contract, storage fallback, fake-DOM and Chromium tests. Post-merge development-log workflow 46245205172 passed. Latest isolated branch commit is 8443e00260cfc073de5bfdb205f70647e312990f.
- **Repository reconciliation:** no open PRs remain; Issues #5 and #7 remain open. Historical branches were compared and preserved. The battle-core branch is 12 ahead/81 behind; campaign-battle-outcomes 24/69; resumable-battles 22/64; demo-world-resources 31/81; resource-reconciliation 9/75; daily-companion-payments 18/24; old resource-gathering 7/10. These branches overlap integrated battle/save/map/resource files and were not force-merged. Old Lantern Run branches are likewise divergent (12–48 ahead and 80 behind); the isolated sidegame/lantern-run base is authoritative.
- **Untested:** physical Android on both projects; cold browser-restart/offline cache recovery after Iron Crown cache v24; map-triggered live casualty creation in Chromium (controller-driven casualty integration is verified separately).
- **Next priorities:** Iron Crown — make stored resources matter through one narrow settlement objective, then validate its save/reload and campaign-time costs; close the map-triggered casualty UI gap and complete map/mobile acceptance. Lantern Run — keep four ruins stable and perform physical Android touch/keyboard checks when hardware is available; do not add another mechanic without observed need.


### 29 Nov 2026 — Pages retry reliability follow-up

- **PR #68:** merged the Pages workflow fix as f5bf0599b125878861244d1c02a01527b11da344. The workflow now gives the upload and deploy steps the same attempt-specific artifact name, github-pages-${{ github.run_attempt }}. The action metadata was verified: upload-pages-artifact@v3 accepts name and deploy-pages@v4 accepts artifact_name.
- **Why:** the docs-only main commit's first Pages deployment uploaded an artifact but the deploy step temporarily found zero; retrying the failed job then found two artifacts with the same default name and failed as ambiguous. The gameplay/storehouse merge's Pages deployment had already succeeded. The attempt-specific name removes this duplicate-name retry failure mode.
- **Verification:** PR #68 workflow 46245744232 passed syntax, all root Node tests and Chromium smoke. Main JavaScript workflow 46245831522 passed after merge. The new Pages deployment workflow 46245831527 succeeded with the attempt-specific artifact name.
- **Current refs:** main f5bf0599b125878861244d1c02a01527b11da344; isolated Lantern Run sidegame/lantern-run 8443e00260cfc073de5bfdb205f70647e312990f.
- **Final status:** no open PRs; Issues #5 and #7 remain open. PR #66's storehouse implementation is merged; PR #67's expedition summary is merged only into the isolated Lantern Run branch. No physical Android test is claimed.



### 29 Nov 2026 — map marker hierarchy and responsive legend

- **Status:** Merged through PR #70 into main as bcaa8561a9d11e3cc782cbc3c3a8a1c973455c21.
- **Branch:** `feature/map-marker-hierarchy-2026-11-29`, based on main after the 29 Nov documentation and Pages-retry merges.
- **Goal:** Complete a small part of Issue #5's map hierarchy acceptance without changing world data or campaign state.
- **Changes:** SVG marker order is now resource sites → settlements → roaming parties → discoveries → travel route → player. This keeps settlements above nearby resource icons, roaming parties above settlements, discoveries and route visible above those markers, and the player on top.
- **Legend:** The map now exposes a named group distinguishing the player, settlements, resource sites, unexplored landmarks, hostile parties, neutral caravans, travel route and region labels. The legend remains visible at narrow widths as a horizontally scrollable row instead of disappearing.
- **PWA:** Service-worker shell cache advanced from v24 to v25 so existing clients can receive the changed HTML/CSS.
- **Tests added:** map UI contract assertions for legend categories and layer order; Chromium assertions for the actual SVG layer order, accessible legend, 320px visibility/scrolling, viewport containment and no page-level horizontal overflow.
- **Files:** `index.html`, `styles/main.css`, `sw.js`, `tests/map-resource-ui.test.js`, `tests/browser-smoke.js`, `README.md`.
- **Validation:** Final PR-head Chromium/Node workflow 46247139979 and feature-push workflow 46247132392 passed. Post-merge main JavaScript checks 46247222340 and Pages deployment 46247222362 passed. The 320px layout check is desktop Chromium viewport emulation, not physical Android.
- **Next:** Complete map/resource/settlement panel review at desktop and narrow widths. Physical Android and cold browser-restart/offline cache recovery after v25 remain outstanding.


### 29 Nov 2026 — Lantern Run expedition completion

- **Status:** Merged into the isolated sidegame/lantern-run branch through PR #71 as b332fd98e67575474ec32f8aeaee8e382b215992.
- **Change:** The fourth successful escape now announces “Expedition complete! All 4 ruins cleared.” The final action is “Replay expedition”; it starts at Broken Nave and preserves all four personal-best records. The first three escapes still offer “Next ruin”; failed runs still offer “Try again”.
- **Compatibility:** No state, route layout, score formula, progress storage key/schema or runtime dependency changed. Completion is derived from the current level and existing level count.
- **Validation:** PR workflow 46246989861, feature push workflow 46246893386, and post-merge isolated-branch workflow 46247063589 passed. Coverage includes deterministic state, progress persistence, UI contract, storage fallback, fake-DOM interactions and real Chromium completion/replay. Physical Android remains untested.
- **Next:** Keep the four layouts stable; prioritize physical touch/keyboard feedback over another mechanic.


### 29 Nov 2026 — final two-track refs and branch reconciliation

- **Current refs:** Iron Crown main = bcaa8561a9d11e3cc782cbc3c3a8a1c973455c21; isolated Lantern Run sidegame/lantern-run = b332fd98e67575474ec32f8aeaee8e382b215992.
- **Merged PRs:** #69 documentation/Pages retry hand-off (cf0feace2bebb058d6bf2d0af37751d17befa7f4); #70 map marker hierarchy and responsive legend (bcaa8561a9d11e3cc782cbc3c3a8a1c973455c21); #71 Lantern Run expedition completion (b332fd98e67575474ec32f8aeaee8e382b215992). No open pull requests remain.
- **Issue #5:** PR #70's marker hierarchy/legend acceptance is implemented and browser-tested. Remaining acceptance: full desktop/narrow-mobile resource and settlement panel review, physical Android, and cold offline/browser-restart recovery after cache v25. A progress comment was added to Issue #5.
- **Issue #7:** remains open; no artificial loyalty producers were added. Add protection, promise, reckless-order or unpaid-wage events only when their real gameplay systems and replay-safe commit points exist.
- **Historical branch audit against current main:** feature/battle-core 12 ahead / 85 behind; feature/campaign-battle-outcomes 24 / 73; feature/resumable-campaign-battles 22 / 68; feature/demo-world-resources 31 / 85; feature/daily-companion-payments 18 / 28; feature/campaign-live-casualty-browser-2026-11-28 7 / 8; fix/camp-recovery-for-companions-rebased 8 / 71; old Lantern Run accessibility branch 12 / 84. The settlement-storehouse source branch is 21 ahead / 3 behind and overlaps resource, save, UI and documentation files already integrated through PR #66. These are historical proposals, not safe merge candidates: preserve them, do not force-merge or delete.
- **Remaining untested:** physical Android on both projects; cold browser-restart/offline cache recovery after Iron Crown cache v25. Desktop Chromium at 320px is viewport emulation, not a physical-device test.
- **Next priorities:** Iron Crown — finish map/panel acceptance, then define one small campaign objective that consumes stored resources through the authoritative resource service; keep the map-triggered battle casualty path on the backlog unless a specific UI integration risk is found. Lantern Run — freeze the four-ruin mechanics and prioritize physical-device feedback.


### 30 Nov 2026 — Kingsbridge provisioning vertical slice

- **Status:** Implemented on `feature/kingsbridge-patrol-provisions-2026-11-30`; pending PR and CI review.
- **Goal:** Make existing settlement-stored materials useful through one finite campaign objective rather than adding a second inventory or broad crafting/market system.
- **Objective:** At Kingsbridge, deliver 4 Grain and 2 Fish from its existing storehouse to provision the King's Road patrol. Successful completion costs 60 campaign minutes and awards 5 supplies once per campaign.
- **Architecture:** `campaign-resources.js` remains the sole writer for site stock, carried materials and storehouse quantities; it now exposes validated, time-gated `inspectStorehouseConsumption` and `consumeStorehouse` operations. `campaign-objectives.js` owns the objective definition, completion flag and supply reward. The settlement activity panel exposes the action only at Kingsbridge.
- **Persistence:** Save schema advances v13→v14. `completedCampaignObjectives` is bounded, deduplicated and sanitised; legacy saves migrate with an empty list. The existing roster, battle checkpoints, replay ledgers and storehouses remain intact. Service-worker shell cache advances v25→v26 and includes the objective module.
- **Tests added/updated:** Resource service consumption and rejection tests; objective exactly-once/reward/time tests; save v13→v14 migration and completion persistence; Chromium v13 load → Kingsbridge contract → material consumption → supply reward → reload → duplicate prevention.
- **Untested until CI:** PR-head Node/Chromium checks and Pages deployment. No physical Android test is claimed.
- **Next:** Use the same narrow pattern for one additional objective only after the first one passes end-to-end; finish remaining Issue #5 desktop/narrow-panel and cold offline cache acceptance. Do not add artificial loyalty events.



### 1 Dec 2026 — Kingsbridge provisioning and two-track hand-off

#### Track A — Iron Crown

- **Starting baseline:** main at 2ac95f6ed6941c8152680a68cd8f77ce41fc9d1f. Inspected the current coordination contract, main, recent commits, branches, Issues #5/#7 and comments, open PR #73, its diff, comments/reviews and CI state. PR #73 was 15 commits ahead / 0 behind main, with no review comments or requested changes; the branch was mergeable.
- **PR #73 merged:** feat(campaign): make stored materials useful through Kingsbridge patrol provisioning merged to main as 54aa9a69b1df7f9d8d4fd45a57f2148a5ee2a88c.
- **Objective:** At Kingsbridge, deliver 4 Grain + 2 Fish from the existing storehouse to provision the King's Road patrol. Successful completion consumes those materials, advances campaign time by 60 minutes and awards 5 supplies once. The settlement panel exposes the action only at Kingsbridge.
- **Ownership:** campaign-resources.js remains the single writer for site stock, carried raw materials and settlement stores. It now validates storehouse consumption. campaign-objectives.js owns the objective ID, completion list and reward. No second inventory or generic quest framework was introduced.
- **Persistence/PWA:** Save v14 adds completedCampaignObjectives; v13→v14 migration preserves the existing roster, party, battle checkpoints, replay ledgers and resource/storehouse state. Service-worker shell cache is v26 and includes the objective module.
- **CI corrections during review:** The first PR run exposed stale v25 cache assertions and save-v13 assertions in existing UI/browser tests. These were updated to v26/v14. The objective Node test was corrected to compare a VM-created array across realms via JSON; the Chromium test now matches the UI's actual completed-state message. Final PR workflow 46613240501 passed; final branch-push workflow 46613230631 passed; post-merge main workflow 46613438037 passed; Pages deployment 46613437963 succeeded.
- **Browser evidence:** Real Chromium loads a v13 campaign at Kingsbridge, completes the objective, verifies 4 Grain and 2 Fish consumed, +5 supplies, exactly 60 campaign minutes, save v14, reload and duplicate-completion rejection. The Node suite covers invalid settlement/phase, missing materials, reward capacity, failed time advancement, no-mutation rejection and exactly-once completion.
- **Issues:** Issue #5 updated with the objective and v14 baseline; remains open for remaining map/region, desktop/narrow-panel, physical Android and cold browser-restart/offline v26 acceptance. Issue #7 updated to save v14; no new loyalty producer was added. Protection, promises, unpaid wages and tactical-order events remain deferred until their real gameplay actions and replay-safe commit points exist.
- **Untested:** Physical Android and cold browser-restart/offline cache recovery after v26. Chromium viewport tests are not physical-device tests.

#### Track B — Lantern Run

- The side game remains isolated in side-game/lantern-run/ on branch sidegame/lantern-run; it is not mixed into Iron Crown's main branch.
- **PR #74 merged** into the side-game branch as 0afde421c1eda8fe104b1bbc275df8fbeb6ce6ac. Corrected the README to four ruins, documented the progress and storage-fallback test commands, and recorded the current completion/replay baseline. PR workflow 46612840475 and post-merge branch workflow 46613133044 passed.
- **PR #75 merged** into the side-game branch as 2b3efbc874f75dffd646650b55dbb7ab68f17bae. Corrected the remaining stale “third-to-first” wraparound wording to “fourth-to-first”. PR workflow 46613391833 passed. No game rules, level layouts, scoring, progress schema or dependencies changed.
- **Current side-game design:** Four deterministic 5×5 ruins, keyboard and adjacent-tile touch controls, bounded safe-route hint, independent best scores, combined expedition summary, completion and replay. Mechanics remain frozen pending device feedback.
- **Untested:** Physical Android touch/keyboard testing. Touch-emulated Chromium is not a physical device test.

#### Repository state and next priorities

- **Open PRs at hand-off:** none expected after PR #73, #74 and #75 merges; verify the current GitHub queue before the next feature.
- Historical battle, loyalty, map and resource branches remain preserved. Do not force-merge older snapshots that overlap current campaign state, save, battle, map or resource contracts.
- **Next Iron Crown priority:** finish Issue #5's map/resource/settlement panel desktop and narrow-width acceptance, then perform physical Android and cold offline/restart checks. Add another material-consuming objective only after the first one receives gameplay feedback; keep the resource service authoritative.
- **Next Lantern Run priority:** keep the four-level loop stable, validate on physical Android when hardware is available, and fix only observed usability defects.


#### 1 Dec 2026 — historical branch comparison against current main

- feature/battle-core: 12 ahead / 112 behind; changes are an older battle-simulation and test snapshot plus coordination text.
- feature/campaign-battle-outcomes: 24 ahead / 100 behind across 18 files, including campaign-battle, battle simulation, roster, party, save, state, game and documentation.
- feature/resumable-campaign-battles: 22 ahead / 95 behind across 15 files, including battle simulation/view, campaign battle, save, state, game and tests.
- feature/demo-world-resources: 31 ahead / 112 behind across 7 files.
- feature/daily-companion-payments: 18 ahead / 55 behind across 16 files; the current payment producer is already integrated through later mainline work.
- feature/campaign-settlement-storehouses-2026-11-29: 21 ahead / 32 behind across 18 files, overlapping the resource service, save, state, settlement UI, PWA shell and tests now integrated through PR #66 and the v14 objective work.
- fix/camp-recovery-for-companions-rebased: 8 ahead / 98 behind across 7 files; feature/campaign-live-casualty-browser-2026-11-28: 7 ahead / 35 behind across 4 files. The current mainline has the casualty/recovery browser test from PR #62.
- These branches remain preserved as historical snapshots. Their changes overlap newer authoritative contracts and should not be wholesale merged or force-updated; recover only a specific still-missing behaviour with a fresh, narrowly scoped branch and tests.


### 2 Dec 2026 — mobile zoom and board accessibility hand-off

#### Track A — Iron Crown

- **Starting baseline:** `main` at `0820bf361eb79cefeed0a80098fb13985ea11276`. Inspected current repository metadata, all open PRs (none at start), Issues #5/#7 and their latest comments, recent commits, coordination contract, main tree, and the relevant map, campaign-objective, resource and test modules.
- **PR #77 merged:** `fix(a11y): preserve mobile zoom on the campaign map` merged to `main` as `a323602f9771670568a307f39e681c5bee7e2b40`.
- **Finding/change:** The campaign viewport previously set `maximum-scale=1,user-scalable=no`, preventing users from pinch-zooming on mobile. The viewport now retains `width=device-width,initial-scale=1` without disabling or capping user zoom. This is an accessibility-only change; campaign state and save schema remain v14.
- **PWA/tests:** Service-worker shell cache advanced v26→v27. Updated the known cache-contract assertions in battle-view, campaign-payment UI, campaign-training UI and map-resource UI tests. Added static assertions and real Chromium checks that the viewport metadata does not disable/cap zoom.
- **Validation:** PR workflow `46846268379` passed. Post-merge main JavaScript/Node/Chromium workflow `46846553310` passed. GitHub Pages deployment `46846553037` succeeded for main commit `a323602f9771670568a307f39e681c5bee7e2b40`. Issue #5 received the v27 accessibility and deployment update.
- **Remaining:** physical Android testing and cold browser-restart/offline cache recovery after v27 remain unverified. Full desktop/narrow-screen settlement/resource panel review remains part of Issue #5. Issue #7 was inspected but no loyalty producers were added; protection/promises/unpaid wages/tactical events still require real gameplay commit points.

#### Track B — Lantern Run

- **Isolation:** Side game remains in `side-game/lantern-run/` on the dedicated `sidegame/lantern-run` branch; no side-game files were merged into Iron Crown `main`.
- **PR #78 merged:** `fix(a11y): expose Lantern Run board rows to assistive technology` merged into `sidegame/lantern-run` as `74fd4335574640e335d35164abd701faf77ef2aa`; the validation hand-off was then recorded in the side-game development log at `2999bf70e97bcd9afbe7397a7a733e2769fd8f78`.
- **Finding/change:** The board declared `role="grid"` but previously rendered 25 direct `gridcell` children. It now renders five `role="row"` containers with five `role="gridcell"` children each; rows expose one-based `aria-rowindex`, cells expose one-based `aria-colindex`. CSS preserves the 5×5 layout and cell selectors.
- **Regression coverage:** UI contract and fake-DOM interaction tests verify the hierarchy and indexes. Real Chromium checks five rows/five cells per row and then runs the existing keyboard, touch, four-route progression, scoring, storage/reload, completion and replay path.
- **Validation:** Exact PR-head push workflow `46846460361` passed all deterministic, progress, UI-contract, storage-fallback, fake-DOM and real Chromium stages. Post-merge side-game workflow `46846839088` passed, and the follow-up development-log commit workflow `46847063287` also passed the full suite. The duplicate PR-triggered workflow `46846482302` remained in progress at final poll, but the same PR-head SHA passed the full push workflow and the merged commit passed the post-merge workflow. An intermediate push at the initial HTML-only commit failed while the UI harness still expected flat cells; the dependent tests were updated and final head validation passed. No physical Android test is claimed.
- **Compatibility:** No trap layout, move rules, hint behaviour, score formula, progress key/schema or runtime dependency changed.

#### Branch reconciliation and next priorities

- At session start, no PRs were open. PR #77 is merged to main; PR #78 is merged only to the side-game branch. The documentation PR for this hand-off is separate.
- Historical feature branches remain preserved. Current comparisons against main: map-marker-hierarchy 10 ahead / 32 behind; Kingsbridge provisioning branch 0 ahead / 5 behind; settlement-storehouse branch 21 ahead / 36 behind; campaign-battle-outcomes 24 ahead / 104 behind; battle-core 12 ahead / 116 behind. These older branches overlap current UI, save, resource and battle contracts; no wholesale merge or force-update is safe.
- **Next Iron Crown priority:** finish Issue #5's desktop/narrow settlement and resource panel acceptance, then physical Android and cold offline/restart validation after v27. Continue the connected campaign loop only where a real action and authoritative state contract exist; keep save v14 and the single resource writer.
- **Next Lantern Run priority:** keep four ruins stable, recheck post-merge workflow `46846839088`, and prioritize physical-device touch/keyboard feedback when hardware is available. Do not add another mechanic before observed usability needs.


### 13 Dec 2026 — cache-contract reconciliation

- Re-read current `main` README, `sw.js`, resource contract, PR #80 discussion, Issues #5/#7 and branch list. The current main shell cache is **v27** (`sw.js` and README agree); Issue #5's current body still says v26 and `docs/CAMPAIGN_RESOURCE_CONTRACT.md` had a stale v26 sentence.
- The resource-contract sentence was corrected to v27. The GitHub contents writes landed directly on `main` (commits `8e754e571685bb01491425232cc86aca0d6de44f` and `df882e38a453ed7b0f0378ab4e2cba88536693b8`), rather than advancing PR #80's head. These are documentation-only changes; no cache bump, gameplay or save-schema change occurred.
- Start-of-run main baseline was `c8712fb904caa1c6d28fd231ae8f89d68109f497`; main now includes the two documentation commits. PR #80 remains draft and its branch is diverged (3 ahead / 3 behind main; GitHub currently reports not mergeable), so do not merge it as-is. Historical overlapping feature branches remain preserved.
- **Track A next:** finish Issue #5 marker hierarchy, desktop/narrow layout and cold offline/restart criteria with actual Chromium/device evidence. Issue #7 still defers unbacked loyalty events.
- **Track B:** The Last Steward PR #2 remains draft; the unknown-scene fallback patch is plausible but no Actions workflows exist in that repository. Next action is an executable deterministic regression harness for scene canonicalization/save-load; no runtime tests were run this session.
- **Checks:** No local/manual Node, Chromium, Android or offline-runtime execution was available. GitHub Actions JavaScript checks passed on commits `8e754e571685bb01491425232cc86aca0d6de44f` and `df882e38a453ed7b0f0378ab4e2cba88536693b8`; Pages deployment succeeded for `df882e38a453ed7b0f0378ab4e2cba88536693b8`. Checks and Pages deployment for latest main commit `4c91d7d718b309804ad4cb8c4e37917a80a66831` were queued at last poll; physical Android/cold offline runtime remain untested.


### 16 Dec 2026 — automation reconciliation and side-game regression

#### Track A — Iron Crown

- Re-read this coordination file, current main (c8d3cbcc23180ce95a719ec4f3191ed1e2cb297b), recent commits, branch inventory, open PR/issue collections, PR #80 discussion and Issues #5/#7.
- PR #80 was a documentation-only snapshot based on c8712fb904caa1c6d28fd231ae8f89d68109f497; compare against current main showed 3 commits ahead / 4 behind and only docs/CHATGPT_COORDINATION.md changed (+36 lines). It was closed as superseded; branch docs/daily-handoff-2026-12-03 is preserved. No gameplay code was deleted or merged.
- sw.js confirms shell cache iron-crown-shell-v27; Issue #5's stale v26 prose was corrected to v27. Save schema remains v14. Issue #5 remains open for marker/route/region acceptance, desktop/narrow map and panel validation, physical Android and cold browser-restart/offline recovery after v27.
- Issue #7 remains open. Its existing real producers (discovery, training, daily pay, battle outcomes) are documented; no artificial loyalty producers were added. Add further producers only when the corresponding gameplay action and replay-safe commit point exist.
- Historical feature branches remain preserved. The large battle, resource, settlement and map snapshots overlap integrated mainline contracts; do not wholesale merge them. The next gameplay vertical slice should use the existing authoritative battle result contract to connect encounter start/return and apply fielded casualties while preserving untouched reserves, but only after a fresh focused branch and tests.
- No Iron Crown gameplay changes or runtime/device tests were made in this run. Previously observed successful CI and Pages runs are historical, not fresh validation.

#### Track B — The Last Steward

- Current main baseline before this hand-off: 2c16d780b5d68fd7c9c89d3fbc1766f4063295eb. PR #3 branch test/scene-fallback-regression-pr2 was compared against main and contained only the canonical scene fallback correction, its structural test, and a small Node 20 workflow.
- The initial test regex incorrectly required a leading space before document.querySelectorAll; source inspection found the actual newline had no leading space. Corrected the expression to tolerate whitespace in commit 1fd80efe610fa93c13638672fe93320bbfc6bab7.
- Added .github/workflows/scene-fallback.yml in commit 20c2a8a0ef162d697d67fea68386dde6a1f84fad. GitHub Actions run 49756123999 completed successfully; job step 'Run scene fallback source-contract checks' passed under Node 20. Six equivalent structural assertions also passed in the available V8 environment. This is source-contract coverage, not a DOM/browser/full-campaign test.
- PR #3 was marked ready and squash-merged to main as 0242fac39ecde60ea60ae653e007616ece1b6ea0. Duplicate PR #2 was closed as superseded; its branch fix/canonicalize-invalid-scene remains preserved. PR #3's branch remains historical after merge.
- Next: add behavior-level save/load and malformed-save tests, then validate seven-day progression and all three endings. Do not claim a full campaign playthrough or mobile test.

#### Checks and hand-off

- Verified GitHub Actions run: The Last Steward scene fallback Node 20 workflow 49756123999 — success.
- V8 structural assertions against the PR branch source — 6/6 passed.
- No physical Android, browser playthrough, offline restart or Iron Crown runtime test performed.
- Next Iron Crown priority: finish Issue #5 release acceptance; next Last Steward priority: save/load and malformed-save regression coverage.


### 17 Dec 2026 — post-merge audit and side-game hardening

#### Track A — Iron Crown

- PR #81 (documentation-only reconciliation) passed GitHub Actions JavaScript checks and was squash-merged to `main` as `5ce2c2cf513ae6d6bc836f03885aa3d11fdded00`. Post-merge workflow runs `50013815023` and `50013814923` were both observed completed successfully.
- Re-read the current coordination contract, main source, branch/PR/issue inventory and Issues #5/#7. The campaign battle vertical slice is already integrated on main: `js/characters/campaign-battle.js` owns campaign encounter start/result/replay handling; `js/game.js` creates the campaign battle controller and battle view, starts it from hostile roaming-party encounters, checkpoints active battles, restores checkpoints on load, and updates campaign UI on completion.
- The battle result adapter verifies the pending battle ID and exact named participant IDs, applies troop survivors from the simulation's total survivor breakdown (fielded survivors plus untouched reserves), applies named-character outcomes, records resolved battle IDs (bounded to 200), and saves before clearing the pending encounter. Existing regression files include `tests/battle-simulation.test.js`, `tests/campaign-battle.test.js`, and `tests/campaign-battle-casualty.test.js`.
- Do not create a second campaign battle adapter. Next code review should concentrate on end-to-end encounter entry/return, reserve arithmetic, result replay and save/reload using the existing adapter and tests.
- Issue #5 remains the release-critical open item: marker hierarchy/route landmarks, desktop and narrow layout acceptance for map/resource/settlement panels, physical Android validation, and cold restart/offline recovery after shell cache v27. Issue #7 remains gated on real gameplay actions for additional loyalty events; do not add synthetic producers.
- No Iron Crown gameplay source was changed in this run. No local Node, Chromium, physical Android or cold-offline test was run.

#### Track B — Lantern Run (isolated side-game branch)

- Correct project identity: Lantern Run is the autonomous side game in `side-game/lantern-run/`, isolated on `sidegame/lantern-run` and its feature branches. The Last Steward is a separate narrative project, not this scheduled side-game track.
- Audited the side-game README, development log, state/progress modules, deterministic tests, storage fallback harness, and dedicated workflow. Four fixed 5×5 ruins, scoring, hints, records, keyboard/touch UI, semantic grid rows and real Chromium CI are already present; no new mechanic was warranted.
- Found a narrow state-contract inconsistency: `hint()` rejected exhausted-light and out-of-board states, while `move()` still accepted a non-ended state with zero/negative light or invalid coordinates. Movement now fails closed by returning the original state unchanged for exhausted light or out-of-board positions.
- Added three identity-preserving regressions (zero light, negative light, out-of-board position) and recorded the change in `side-game/lantern-run/DEVELOPMENT_LOG.md`.
- Branch: `sidegame/lantern-run-state-guards-2026-12-17`. PR #82 targets only `sidegame/lantern-run`, not `main`. Its dedicated deterministic + fake-DOM + Chromium workflow `50014064510` was in progress at hand-off; do not merge until all stages pass.
- No local Node/Playwright execution or physical Android/screen-reader test was performed. Preserve all four layouts, score formula and progress schema.

#### Next priorities

- **Iron Crown:** complete Issue #5's map/panel release acceptance with browser and device evidence; retain the existing campaign battle adapter and verify its regression suite rather than duplicating it.
- **Lantern Run:** wait for PR #82's full CI result; merge only if deterministic, UI, storage, fake-DOM and real Chromium stages all pass. Then keep mechanics stable pending physical-device feedback.


### 17 Dec 2026 — validation results and merge closure

- **PR #82 — Lantern Run:** dedicated PR-head workflow `50014064510` passed all deterministic state/progress, UI contract, storage fallback, fake-DOM interaction and real Chromium stages. PR #82 was squash-merged into the isolated `sidegame/lantern-run` branch as `00f0371b3013673c3e49b01ddb827812bb5cffcf`; post-merge workflow `50014304224` also passed. The side game now rejects exhausted-light and out-of-board movement states without mutation. No physical Android or real screen-reader test was performed.
- **PR #83 — coordination hand-off:** merged to `main` as `9fff70dc74b13c7524bf4368bdcc2bbf90211f34`. Full JavaScript/Node and real Chromium workflow `50014173159` passed.
- **Campaign reserve regression:** PR #84 was superseded after main advanced by the documentation merge; its branch was preserved. Replacement PR #85 was based on current main and added `tests/campaign-battle-reserves.test.js`, exercising 20 campaign foot troops with a 12-unit field cap, eight untouched reserves, total survivor accounting and exactly-once result replay.
- PR #85 full workflow `50014578253` passed JavaScript syntax, every focused Node test, Playwright installation and the real Chromium campaign smoke test. PR #85 was squash-merged to `main` as `5cc407d4fa5430fd6c52285ec2848cb4b0d7cb0b`.
- No production campaign code or save schema changed in the reserve test PR. The existing battle adapter remains authoritative; no duplicate integration was added.
- **Outstanding:** Issue #5 still requires marker/route hierarchy and explicit desktop/narrow map, resource-panel and settlement-panel acceptance, physical Android validation, and cold restart/offline cache recovery after v27. Issue #7 still defers loyalty producers without real successful actions and replay-safe commit points.
- **Checks not performed:** no local checkout, manual Node execution, physical Android, real screen-reader, or user-device cold-offline test. CI Chromium tests are real browser tests in GitHub Actions, not physical-device tests.


### 18 Dec 2026 — validation and side-game regression hand-off

- **Main baseline:** `9e42570c0a97d92dcb4155c77bcb9bb12f388bbb`. PR #86 (documentation-only 17 December validation record) was squash-merged after its JavaScript workflow `50014815845` passed. No campaign source or save schema changed in that merge.
- **Iron Crown current work:** Issues #5 and #7 remain open. Issue #5 remains the release-critical map/world acceptance gate: marker/route hierarchy, desktop and narrow-screen map/resource/settlement panel validation, physical Android, and cold restart/offline recovery after cache v27. Issue #7 remains gated on real gameplay actions and replay-safe event commit points. No gameplay source change was made this session; no checkout-backed local Node, manual browser, Android, or offline test was performed.
- **Track B identity:** Lantern Run remains isolated in `side-game/lantern-run/` on `sidegame/lantern-run`; it is not The Last Steward and does not alter Iron Crown campaign runtime.
- **Lantern Run finding:** All four deterministic escape routes had coverage, but the safe-hint regression loop covered only levels 0–2. Branch `test/lantern-fourth-ruin-hints-2026-12-18` extends that same contract to level 3 (Gilded Observatory), asserting a valid safe first hint, non-terminal hinted move, and no mutation/light consumption. No gameplay, scoring, layout or progress schema changed.
- **Lantern Run PR:** #87 targets `sidegame/lantern-run`, not `main`. Its latest head is `ee0067b51a64682cd2854965979a9bb8bf4fad7a`; PR-head CI runs `50254628263` and `50254652931` were in progress at hand-off. Preserve the complete prior development log; the PR contains only the focused test extension and an appended log entry. Merge only after deterministic and Chromium workflow success.
- **Next:** Iron Crown — deliver Issue #5 acceptance with real browser/device evidence. Lantern Run — verify PR #87 CI, merge only on success, then hold mechanics stable pending physical-device and screen-reader feedback.


### Daily lead hand-off — 20 Dec 2026

- **Main baseline:** `105b67a433f3a1c9d76a750cb1507e459b5555fc` (18 Dec coordination hand-off merged 19 Dec). Save schema v14; service-worker shell cache v27.
- **Open mainline issues:** #5 map/world release acceptance; #7 remaining loyalty producers. No open mainline PRs were returned by the repository-scoped PR search at audit time.
- **Issue #5 audit:** Existing `tests/map-resource-ui.test.js` asserts the marker legend categories, SVG layer priority (resource sites → settlements → roaming parties → discoveries → travel route → player), narrow-screen scrollable legend, map focus destination, and resource/settlement panel hooks. Issue history records the marker hierarchy implementation in PR #70 (29 Nov). A comment was added to Issue #5 clarifying that this implementation should not be duplicated. Remaining release gates are full desktop/narrow map + resource/settlement panel behavior validation, physical Android testing, and cold browser-restart/offline recovery after cache v27.
- **Branch reconciliation:** Compared `feature/map-marker-hierarchy-2026-11-29` (10 ahead / 43 behind), `feature/demo-world-resource-reconciliation` (9 ahead / 121 behind), and `feature/demo-world-resources` (31 ahead / 127 behind) against main. All are divergent and overlap shared map/world/UI/service-worker/test files. Their useful history is preserved; none was force-merged. Current main already contains the resource catalogue, campaign resource service, settlement storehouses, and material-consuming objective.
- **Issue #7:** No new loyalty producers added. Protection, abandonment, promises, unpaid wages and tactical-order events remain deferred until actual gameplay actions and replay-safe commit points exist.
- **Side game:** Lantern Run exhaustive all-cell hint regression is proposed in PR #90 on isolated branch `sidegame/lantern-hint-all-cells-2026-12-20`; workflow run 50599982813 was in progress at hand-off. The first draft PR #89 was closed as superseded after moving the change to the workflow-triggering sidegame branch.
- **Checks:** Mainline JavaScript workflow 50465023056 and Pages deployment 50465023052 passed for main. No new Iron Crown gameplay code changed and no physical Android/offline test was performed this session.
- **Next action:** Close the remaining Issue #5 browser acceptance gaps with explicit desktop and 320px panel behavior assertions; obtain physical Android and cold offline/restart evidence when available. Keep the December 31 demo scope focused on the connected campaign loop and release stability.


### Daily lead hand-off — 21 Dec 2026

- **Verified main baseline:** `641cada09879c6c94d7e278404989d3821402b94`. The repository has no open PRs targeting `main` at this audit; open issues remain #5 (map/world release acceptance) and #7 (loyalty event producers). Save schema remains v14 and service-worker cache v27 per the issue/coordination contract.
- **Mainline CI/deployment:** JavaScript checks `50600031924` and Pages deployment `50600031964` completed successfully for main commit `641cada0`. Lantern Run post-merge checks `50600043925` and `50600051195` also completed successfully for isolated branch commits.
- **Issue #5 review:** Re-read its current acceptance checklist, history and `tests/map-resource-ui.test.js`. The test currently verifies viewport zoom accessibility, map/resource DOM hooks, keyboard focus target, Escape handling, marker layer order, labelled legend categories, narrow-screen legend horizontal scrolling/touch behavior, resource panel hooks and service-worker v27 assets. The CSS defines desktop side panels and a <=620px resource bottom sheet; town panel adapts at <=620px and storehouse controls at <=360px. These are source/contract assertions and CSS declarations, not a measured real-browser viewport acceptance run. The issue remains open for explicit desktop + narrow-screen panel behavior, physical Android, and cold restart/offline recovery. MAP/WORLD owns presentation implementation; do not duplicate its work or mutate authoritative campaign resource state from this gameplay track.
- **Branch audit:** Mainline branch inventory contains many historical feature branches. Existing campaign/battle/resource systems are already integrated; do not merge old divergent feature branches by name alone. No branch was rewritten or deleted.
- **Track B identity:** Lantern Run remains isolated in `side-game/lantern-run/`, base branch `sidegame/lantern-run` at `9068e70ec321ed74aca7c3a77b75729f875fdd3c`. Its 20 Dec exhaustive all-cell hint property tests passed in post-merge run `50600043925`; latest log-only commit run `50600051195` also passed.
- **Lantern Run finding:** `game-state.js` normalizes invalid level indexes in `cellKind`, so malformed state objects with a negative, out-of-range, fractional or NaN level could be silently interpreted as ruin 0 by `move` and `hint`. This is inconsistent with fail-closed guards for malformed coordinates/light. Added a strict valid-level guard to movement and hint lookup, preserving `initial(level)`'s intentional safe fallback. Added identity/null regressions for invalid levels and appended this hand-off to `DEVELOPMENT_LOG.md`.
- **Track B PR:** #92 targets only `sidegame/lantern-run` from `sidegame/lantern-invalid-level-guards-2026-12-21`, head `f8c094ee23ebd99e98a9da35184ae95acde1f42c`. Dedicated workflow `50756287321` was in progress at hand-off. Do not merge until all deterministic, progress, UI/storage/interaction and real Chromium stages pass.
- **Checks not performed:** no local Node/Playwright execution, physical Android, real screen-reader, or cold offline/restart test in this run. GitHub Actions results above are CI evidence only.
- **Next:** Iron Crown — complete Issue #5 browser/device/offline acceptance with MAP/WORLD ownership respected; do not add synthetic loyalty producers. Lantern Run — inspect PR #92 CI, merge only after full pass, then retain the four-ruin scope and continue state-contract hardening only where a concrete inconsistency is demonstrated.


### Daily lead hand-off — 22 Dec 2026

- **Main baseline:** `ffde5f9091f50cbb75866cec14113666ba4629b9`, created by merging PR #93 (documentation-only 21 Dec hand-off). PR #93 was merged by squash as `ffde5f9091f50cbb75866cec14113666ba4629b9`. Its JavaScript checks and Pages deployment were newly queued at this hand-off; do not report them as passed until completed.
- **PR #92 / Lantern Run:** PR #92 was merged by squash into isolated base `sidegame/lantern-run` as `00346d328edbf4a529aee1096f7e791040a2c828` after PR-head workflows `50756302510` and `50756287321` completed successfully. The change adds strict level-index guards to `move` and `hint`, preserving the intentional fallback in `initial(level)`; tests cover negative, out-of-range, fractional and NaN indexes and state identity/null behavior. Post-merge Lantern Run workflow `51010667576` was in progress at hand-off.
- **Iron Crown current scope:** No gameplay code or save schema changed. Save v14 and service-worker cache v27 remain the documented contracts. Issue #5 still has three release acceptance gates: explicit desktop/narrow-screen map + resource/settlement panel browser validation, physical Android validation, and cold browser-restart/offline cache recovery. Existing map hierarchy and resource/storehouse systems must not be rebuilt. Issue #7 remains gated on actual successful gameplay actions and replay-safe event commit points; do not fabricate producers.
- **Branch reconciliation:** Historical map/world branches remain preserved because they diverge and overlap shared map/world/UI/service-worker/test files. No force updates, branch deletions or speculative merges were performed.
- **Validation:** PR #92's full dedicated workflow passed on its head. The post-merge Lantern Run workflow and main JavaScript + Pages workflows were still running at hand-off. No local checkout, manual Node/Playwright run, physical Android, real screen-reader or user-device offline test was performed.
- **Next:** Iron Crown — complete Issue #5 acceptance without duplicating MAP/WORLD ownership; check post-merge main CI/deployment before any further merge. Lantern Run — verify post-merge workflow `51010667576`, keep four-ruin scope stable, and only add tests for demonstrated state-contract gaps.

### Daily lead hand-off — 23 Dec 2026

- **Main baseline:** PR #94 (22 Dec documentation hand-off) passed its JavaScript workflow `51010775311` and was squash-merged to `main` as `edf076343c8bf3a11d0ad8f53d061633c492974d`. Post-merge JavaScript checks `51283856474` and GitHub Pages deployment `51283856360` both completed successfully.
- **Iron Crown audit:** Re-read the current coordination contract, current main, open PRs/issues/comments, recent commits and branch inventory. Only PR #94 was open at the start of this run; it is now merged. Issues #5 and #7 remain open. Save v14 and service-worker shell v27 remain the documented contracts.
- **Issue #5 / browser acceptance:** Existing map contract coverage checks marker hierarchy, legend, keyboard focus, resource/settlement hooks and responsive CSS. The existing Chromium smoke test checked the mobile legend and exercised settlement/resource workflows, but did not explicitly assert the open resource and settlement panels' bounds at desktop and 320px widths. Added those explicit geometry, close-control containment, scrollability and no-page-overflow assertions to `tests/browser-smoke.js` on branch `test/map-panel-viewport-acceptance-2026-12-23`. PR is pending creation/CI at this hand-off; do not treat the new browser assertions as passed until its workflow succeeds.
- **Track A scope:** Test-only; no campaign runtime, save schema, service worker or authoritative resource state changed. Historical divergent map/world branches remain preserved. No physical Android or user-device cold-offline test was performed.
- **Track B — Lantern Run:** Audited the isolated `sidegame/lantern-run` branch, README, state/progress modules, deterministic tests, UI contract and browser smoke coverage. Four-ruin layouts, scoring, storage schema, UI and browser workflow remain stable. Found that active-run `move` and `hint` accepted fractional or over-capacity lantern values even though valid game state always has an integer light budget from 1 through 12. Tightened both guards and added regressions for 0.5, 8.5, 13, NaN and Infinity. PR #95 targets only `sidegame/lantern-run`; workflow `51283931568` was in progress at hand-off. No local Node/Playwright or physical-device test was performed.
- **Next:** Iron Crown — verify PR #96 viewport acceptance tests, merge only if full JavaScript/Chromium checks pass, then keep Issue #5 open until physical Android and cold browser-restart/offline recovery are actually verified. Lantern Run — inspect PR #95's complete deterministic/UI/storage/Chromium workflow and merge only on success. Do not expand mechanics without a demonstrated need.

### 23 Dec 2026 — validation closure

- **PR #94:** JavaScript workflow `51010775311` passed; squash-merged to main as `edf076343c8bf3a11d0ad8f53d061633c492974d`.
- **Main post-PR #94:** JavaScript checks `51283856474` and Pages deployment `51283856360` both passed.
- **PR #96 / Issue #5:** Added real Chromium viewport assertions for the settlement activities panel and resource information panel at 1280×900 and 320×720. Checks cover panel bounds, close-control containment, settlement vertical scrolling and page-level horizontal overflow. PR workflow `51284244478` passed all focused Node checks and the real Chromium campaign smoke test. PR #96 was squash-merged to main as `c3bc1c7b48a0ec04eb907f307d7d97e99d7c75fc`.
- **Issue #5 remains open:** automated desktop/narrow viewport panel geometry is now covered. Physical Android validation, cold browser-restart/offline recovery after shell cache v27, and remaining route/region landmark acceptance are still outstanding. A status comment was added to Issue #5.
- **Main post-PR #96:** JavaScript checks `51284411349` and Pages deployment `51284411227` were queued at closure; do not report as passed until completed. No physical-device or user-device offline test was performed.
- **Lantern Run PR #95:** The active light budget is now validated as an integer in the range 1–12 by both movement and hint lookup. Regression cases for 0.5, 8.5, 13, NaN and Infinity passed in dedicated workflow `51284046620` (and push workflow `51284033038`). PR #95 was squash-merged to isolated `sidegame/lantern-run` as `73df1291b0e86abd80ee63f6a085d138131b1cde`; post-merge workflow `51284287273` passed.
- **Next:** Iron Crown — verify post-PR #96 JavaScript and Pages runs, then prioritize physical Android and cold offline/restart evidence; keep Issue #5 open until all release gates pass. Lantern Run — preserve four-ruin scope and treat the passing light-range regression as the new baseline; no further state changes without a demonstrated defect.


### Daily lead hand-off — 24 December 2026

- **Main baseline:** PR #97 merged to `main` as `50f5fc081371cf3e07c51761e4373b39f0e0d5ca`. Its JavaScript workflow `51284502504` passed. Post-merge JavaScript workflow `51548254106` and GitHub Pages deployment `51548253633` both completed successfully.
- **Map/landmark audit:** Main already contains the three decorative region labels (Westmere Coast, The Central Marches, Northpass Highlands), grouped under `#regionLandmarks` with `aria-hidden=true` and `pointer-events=none`. Existing map tests checked only the group ID, not the individual labels or its non-interactive contract.
- **Iron Crown test increment:** PR #99 adds static contract assertions for all three labels, assistive-technology/pointer exclusion and centered CSS anchoring. Branch: `test/map-region-landmark-contract-2026-12-24`; commit: `6e1f9d5eb427ef81016a5eb14ee2c948fd196e89`. JavaScript workflow `51548390583` was still in progress at hand-off; do not merge until it passes. No runtime or device behavior changed.
- **Historical map branches:** `feature/demo-world-resources` is 31 commits ahead / 132 behind main and `feature/map-marker-hierarchy-2026-11-29` is 10 ahead / 48 behind. Their diffs touch shared game/UI/world/cache/test files. Preserve them; do not merge wholesale or force-update. The current mainline map contract is authoritative.
- **Issue #5:** Desktop/320px panel geometry is covered by the merged Chromium tests. Remaining release gates are physical Android validation, cold browser-restart/offline recovery after shell cache v27, and any remaining visual/route landmark acceptance. No physical device test was performed.
- **Side game:** PR #98 merged its documentation into `sidegame/lantern-run` as `23b74456eb00b747cf72536535331d93712faf95`; PR workflow `51284546608` passed and post-merge workflow `51548262211` passed. PR #100 recorded the hand-off and merged as `877087ae8fe22d59e755104b3d32a805ca4ce87d`. Four-ruin gameplay, scoring and progress schema remain unchanged; physical Android and real screen-reader tests remain outstanding.
- **Next:** Verify and, if green, merge PR #99. Continue device/offline release verification for Iron Crown. Keep Lantern Run mechanics frozen and address only test- or device-supported defects.


### Daily lead hand-off — 25 Dec 2026

- **Main baseline:** PR #99 was merged to main as ebe07ecdfb03a723fb41aefd63d7f7dbc31f6c3a. Its dedicated JavaScript workflow 51548390583 passed. PR #99 changed only tests/map-resource-ui.test.js (+9 assertions): all three existing region labels, the decorative group's aria-hidden=true / pointer-events=none contract, and centered CSS anchoring. This closes the static label-assertion gap, not the full route/region runtime acceptance.
- **Main post-merge checks:** JavaScript checks 51757701374 and Pages deployment 51757701344 were queued for the new main commit and remained queued at hand-off. Do not report them as passed until refreshed.
- **Repository audit:** Current main before this documentation PR was ebe07ecdfb03a723fb41aefd63d7f7dbc31f6c3a. The only open PR at audit was #99 (now merged). Open issues remain #5 and #7. Save schema v14 and shell cache v27 remain the current documented contracts. Recent main commits and full branch inventory were inspected.
- **Issue #5:** A status comment records the PR #99 merge and remaining boundaries. Static region-label assertions passed; physical Android validation and cold browser-restart/offline recovery remain unperformed. Keep Issue #5 open. MAP/WORLD owns presentation implementation; no map runtime files or authoritative campaign resource state were changed by this session.
- **Historical branch reconciliation:** Compared feature/demo-world-resources (31 ahead / 134 behind), feature/demo-world-resource-reconciliation (9 ahead / 128 behind), feature/map-marker-hierarchy-2026-11-29 (10 ahead / 50 behind), and feature/battle-core (12 ahead / 134 behind) against main. All are divergent and overlap coordination and/or shared world, UI, service-worker or battle files. Their useful work remains preserved; no force updates, deletions or wholesale merges were attempted. Existing mainline campaign/battle contracts remain authoritative.
- **Track B — Lantern Run:** Re-inspected isolated branch sidegame/lantern-run and its four-ruin state module, state tests, progress persistence, README, UI and development log. Latest branch head before this hand-off was 877087ae8fe22d59e755104b3d32a805ca4ce87d. Its latest post-merge workflow 51548475749 passed. The four deterministic layouts, all-cell safe-hint coverage, strict level-index guards, integer light budget (1–12), scoring and version-1 best-score persistence remain intact. No new runtime defect was demonstrated, so no gameplay code was changed. A documentation-only audit hand-off is being submitted on a branch based on the isolated sidegame branch; its dedicated workflow should rerun the existing suite.
- **Checks and limitations:** PR #99's JavaScript workflow passed. Main post-merge JavaScript and Pages workflows were queued, not yet passed. Lantern Run post-merge workflow passed. No local checkout/manual test, physical Android, real screen-reader, or user-device cold-offline test was performed in this run.
- **Next:** Iron Crown — refresh both main workflows; if green, proceed to release checklist and obtain Android/offline evidence where hardware/network conditions allow. Do not add gameplay features merely to meet a date. Lantern Run — verify documentation-branch workflow; keep four-ruin mechanics frozen and make only evidence-driven reliability or accessibility changes.


### Daily lead hand-off — 26 Dec 2026

- **Fresh repository audit:** Public repository metadata reports `main` at `ebe07ecdfb03a723fb41aefd63d7f7dbc31f6c3a` before today's documentation merge; current branch inventory includes the isolated `sidegame/lantern-run` line. Open PRs at audit start were #102 (base `main`) and #103 (base `sidegame/lantern-run`); both were documentation-only, mergeable and their PR workflows passed: #102 JavaScript workflow `51757848186`, #103 Lantern Run workflow `51757851547`.
- **PR merges:** #102 squash-merged to `main` as `28fbeb0cab185b78eb056d7e3ac7b38175baf009`. #103 squash-merged to `sidegame/lantern-run` as `e8c7c66db43f329449eeed7e9ea8fdbb539844aa`. Both merges succeeded with expected head SHAs.
- **Mainline status:** PR #99 is already merged as `ebe07ecdfb03a723fb41aefd63d7f7dbc31f6c3a`. Main post-#99 JavaScript checks `51757701374` and Pages deployment `51757701344` both passed. Post-PR #102 JavaScript checks `51924364695` and Pages deployment `51924364711` were queued after merge; verify their final results before claiming success.
- **Issue #5 offline-test clarification:** Existing `tests/browser-smoke.js` includes a real Chromium service-worker offline reload: it waits for the service worker to control the page, switches the browser context offline, reloads and verifies the cached campaign shell/Kingsbridge and absence of page errors. This is warm-cache offline-reload coverage. It does not simulate closing the browser/app and relaunching cold while offline, nor physical Android. A precise clarification was added to Issue #5; keep cold-restart and physical-device gates open.
- **Issue #5 remaining:** Region landmark assertion PR #99 is merged; desktop/320px panel geometry is covered by Chromium. The issue's current checklist still lists marker/route/region acceptance and desktop/narrow layout as unchecked, so reconcile those stale checkboxes against merged evidence before closing. Physical Android and cold browser/app restart while offline remain unverified. Do not claim the full release gate is closed.
- **Issue #7:** Remains open. Do not fabricate loyalty event producers; add only when real gameplay actions and replay-safe commit points exist.
- **Historical branches:** Map/world and battle feature branches remain preserved; do not wholesale merge divergent histories. Current mainline campaign/save contracts remain authoritative. Save schema v14 and service-worker shell v27 are unchanged by today's work.
- **Track B:** Lantern Run PR #103 merged into isolated `sidegame/lantern-run` as `e8c7c66db43f329449eeed7e9ea8fdbb539844aa`; its PR workflow passed. The game-state module and deterministic tests were inspected. Existing checks cover four ruin routes, all-cell safe-hint paths, malformed level indexes, malformed light budgets, scoring and state immutability. No new defect was demonstrated, so no gameplay change was made. Post-merge Lantern Run workflow `51924369979` was queued at hand-off.
- **Checks not performed:** No local Node/Playwright invocation, physical Android, real screen-reader, or true browser/app termination followed by cold offline relaunch was performed in this run. GitHub Actions evidence only is reported above.
- **Next:** Iron Crown — verify post-#102 JavaScript and Pages workflows; reconcile Issue #5 checkboxes to existing merged Chromium evidence; prioritize physical Android and cold offline restart. Lantern Run — verify post-#103 workflow; retain four-ruin scope and change mechanics only for a demonstrated defect.


### 27 Dec 2026 — release-readiness audit and side-game state hardening

- **Mainline baseline:** PR #104 (26 Dec release-acceptance hand-off) was squash-merged to `main` as `42e8c59bfaa06b79cec478dc896e947b09f9abba`. Its PR-head JavaScript workflow `51924431945` passed. Post-merge GitHub Pages deployment `52079913690` passed and post-merge JavaScript checks `52079913708` passed.
- **Issue #5 checklist reconciliation:** Updated the acceptance list to reflect merged evidence instead of leaving stale boxes unchecked. Marker layer order/eight-category legend, three decorative region labels, and desktop/320px Chromium panel geometry are now checked. Route-landmark navigation/visibility, physical Android, and true cold browser/app restart while offline remain unchecked. The existing offline browser test is warm-cache service-worker offline reload only.
- **Issue #7:** Still open. No artificial loyalty producers added; all remaining events remain gated on real successful gameplay actions and replay-safe commit points.
- **Historical branches:** Current branch inventory still contains overlapping map/world and battle feature branches. Preserve divergent proposals; no forced merge or destructive branch cleanup. Mainline save schema v14 and service-worker shell cache v27 remain unchanged.
- **Track B merge closure:** PR #105 (Lantern Run stability hand-off) was squash-merged into `sidegame/lantern-run` as `147ad5ba3ab6f99382d4ea41b63944025f26ea13`. Its PR-head workflow `51924440115` passed; post-merge Lantern Run workflows `52079921046` and `52079969791` passed.
- **Track B new defect:** Source review found `move()` silently reset malformed move counters to zero, while `hint()` did not validate move/hint counters; `score()` also clamped malformed terminal counters and could award a score to a fabricated escaped state. PR #106 adds a shared active-state invariant (valid level/coordinates, integer light 1–12, integer moves 0–11 with moves + light = 12, integer hints 0–100), fail-closed movement/hints, and strict score eligibility at the exit. Existing score arithmetic and four routes are unchanged.
- **Track B validation:** PR #106 is open against `sidegame/lantern-run`; latest push workflow `52080092573` was queued at hand-off. Do not merge until deterministic state, progress, UI/storage/interaction and real Chromium stages pass. No local Node/Playwright, physical Android or screen-reader test was performed.
- **Checks not performed:** No physical Android, real screen-reader, or actual browser/app termination followed by cold offline relaunch was performed in this run.
- **Next:** Iron Crown — finish route-landmark acceptance and pursue physical-device/cold-offline evidence; retain the 31 Dec playable-demo target but report any unverified gates. Lantern Run — verify PR #106 full CI; merge only if all stages pass and the existing four-ruin routes and scoring regressions remain green.


### 27 Dec 2026 — post-merge closure correction

- **Correction to the earlier 27 Dec hand-off:** PR #106 is no longer open. Its first deterministic workflow failed because the prior darkness fixture did not satisfy the newly enforced move/light invariant; the fixture was corrected to `moves: 11, light: 1`. The corrected PR-head workflows both passed: push `52080204219` and pull request `52080208501`.
- **Merge:** PR #106 was squash-merged into `sidegame/lantern-run` as `1ea92093e5df81331630d194468624f6e3764518`. Post-merge Lantern Run workflow `52080308186` was queued and then observed in progress; its final result is not yet verified.
- **Main hand-off:** PR #107 passed JavaScript syntax, focused tests and real Chromium campaign smoke tests (workflow `52080162446`) and was squash-merged into `main` as `48d4a8642504b290dadf4d81c16e4d74e5aa44e0`. Post-merge Pages deployment `52080284942` passed. Post-merge JavaScript workflow `52080284938` passed syntax and focused tests and was still installing Chromium at the latest inspection; final browser result remains pending.
- **Track B invariant:** Valid active states now require integer lantern light 1–12, moves 0–11 with `moves + light === 12`, and hints used 0–100. Movement/hints fail closed on malformed counters. Score is awarded only for a structurally valid escaped state at the exit; score arithmetic and progress schema are unchanged.
- **Remaining:** No physical Android, physical keyboard/touch, real screen-reader, or actual browser/app termination followed by cold offline relaunch was performed. Issue #5 remains open for route-landmark acceptance, Android and cold-offline gates. Issue #7 remains open pending real event producers.
- **Next:** Verify the final post-merge Node/Chromium workflow results for main and Lantern Run. Do not claim the 31 Dec playable-demo gate fully satisfied until remaining device/offline and route-landmark acceptance is evidenced.


### 28 Dec 2026 — route acceptance and side-game state validation

- **Fresh audit:** Main was at `48d4a8642504b290dadf4d81c16e4d74e5aa44e0` before today's doc merge. PR #108 was the only open PR at session start; it was documentation-only, had no review comments, and its JavaScript PR workflow `52080372924` passed. PR #108 was squash-merged to main as `24f16c43c7db686d549a333f95f2102c9814894f`. Post-merge JavaScript `52260853779` and Pages deployment `52260853551` both passed.
- **Issue #5:** Current acceptance remains open for route presentation, physical Android and cold browser/app restart while offline. Existing warm-cache service-worker offline reload is covered by Chromium and is not equivalent to a cold restart. A comment was added with today's route-test PR.
- **Iron Crown PR #110:** Added real Chromium assertions for the Kingsbridge→Oakrest active route path, expected dashed stroke/colour/width, and route cleanup on cancellation and arrival. Branch `test/campaign-route-visibility-2026-12-28`; commit `a1e00a1e58efb4c561aaa833b24b5fff7e86e678`. JavaScript syntax and focused Node tests passed; real Chromium smoke test is still running at hand-off. Do not merge until the complete workflow succeeds.
- **Historical branch reconciliation:** Compared `feature/demo-world-resources` (31 ahead/138 behind), `feature/demo-world-resource-reconciliation` (9/132), `feature/battle-core` (12/138), and `feature/campaign-battle-outcomes` (24/126) against main. Map branches overlap `index.html`, `js/data/world.js`, `js/game.js`, CSS and cache files; battle-outcome branches overlap campaign battle, roster, party, save and tests. Main already contains the integrated campaign/battle contracts. Preserve these divergent branches; no force-merge or destructive cleanup.
- **Track B:** The isolated project is at `side-game/lantern-run/` on `sidegame/lantern-run`, not at repository root. Latest merged state is `1ea92093e5df81331630d194468624f6e3764518`; post-merge workflow `52080308186` passed. Found a malformed-state gap: the active-state validator did not require canonical `ended === false` and `outcome === null` markers. PR #109 adds those guards, six regression cases and a development-log entry. Its deterministic, progress, UI contract, storage fallback and interaction stages passed; Chromium installation/browser smoke is still running. Do not merge until the full workflow passes.
- **Checks not performed:** No local Node/Playwright execution, physical Android, physical keyboard/touch, real screen-reader, or true cold offline relaunch was performed in this session.
- **Next:** Iron Crown — verify PR #110 Chromium and merge only on full success; then close only the route-line acceptance item supported by that test, keeping physical Android and cold-offline gates open. Lantern Run — verify PR #109 Chromium and merge only on complete success. Update this hand-off with final workflow/merge SHAs when available.


### 29 Dec 2026 — current-state audit and two-track closure

- **Fresh baseline:** Inspected repository metadata, current main, the coordination document, recent commits, all open PRs/issues, branch inventory, PR discussions, and Issue #5/#7 comments. Main was at 35849195c5f6baf327a506854c8242a3032e1862 before today's documentation-only PR #111 merge. The latest main commit is now 2a9435fe22839ff9905141c8b6d87cd3e56735b9.
- **PR #110:** Confirmed merged to main as 35849195c5f6baf327a506854c8242a3032e1862; its full JavaScript + real Chromium workflow 52261025154 completed successfully. The test covers the active Kingsbridge→Oakrest route path, dashed styling, cancellation cleanup and arrival cleanup. It does not prove route-landmark navigation or physical Android behavior.
- **PR #111:** Documentation-only hand-off was squash-merged to main as 2a9435fe22839ff9905141c8b6d87cd3e56735b9 after its PR JavaScript workflow 52261160810 passed. The merge is complete; no separate post-merge workflow run was returned for the docs-only merge commit.
- **Issue #5:** Keep open. Current main has static assertions for the three decorative region labels and real Chromium coverage for the active travel-route line and its cleanup. Route-landmark navigation/visibility beyond the active line remains unverified. Physical Android and true cold browser/app restart while offline remain unverified. Existing Chromium service-worker offline reload is warm-cache only.
- **Track B PR #109:** Verified PR workflow 52260989829 completed successfully. Squash-merged into the isolated sidegame/lantern-run branch as dcf34361cad533316079b59abdfa1e39959f8782. The change requires canonical active-state markers (ended === false, outcome === null) and adds six malformed-marker regression cases. Existing four ruin layouts, score formula and progress schema are unchanged. Post-merge workflow 52485410438 was queued at inspection; do not claim its result until it completes.
- **Open work:** The repository search returned no open PRs after the two merges. Open Issues #5 and #7 remain. Issue #7 loyalty producers remain deferred until genuine successful gameplay actions and replay-safe commit points exist.
- **Branch reconciliation:** Main remains authoritative. Historical map/world and battle branches are still divergent and touch overlapping shared files; no force updates or destructive cleanup were performed. Preserve them until a specific compatible vertical slice can be reconciled and tested.
- **Checks and limits:** PR #110 real Chromium suite passed; PR #111 JavaScript workflow passed; PR #109 dedicated deterministic/UI/storage/interaction/Chromium PR workflow passed. No local checkout/test execution, physical Android, screen-reader, or cold offline relaunch was performed in this run. The Lantern Run post-merge workflow is queued.
- **Next:** Iron Crown — keep release scope frozen; resolve remaining route-landmark acceptance only with observable browser evidence, and obtain physical Android/cold-offline evidence if available. Lantern Run — verify workflow 52485410438; retain the four-ruin scope and only change behavior for demonstrated defects.


### 30 Dec 2026 — discovery landmark visibility acceptance

- **Branch:** `test/discovery-landmark-visibility-2026-12-30`, based on main after PR #112 merged as `7bec8a2d48defc69aa930298b4849e5c02f85fa4`.
- **Finding:** Existing browser smoke coverage asserted the map marker-layer order and legend but did not verify the actual discovery-landmark visibility rule implemented by `drawDiscoveries()`.
- **Change:** Added a dedicated Chromium context that verifies an undiscovered site appears within the 150-map-unit discovery radius, remains hidden when far away, and a previously discovered site remains visible after restoring a save while far away.
- **Scope:** Browser regression and coordination hand-off only. No world coordinates, discovery rules, campaign state, save schema or service-worker cache changed. This does not claim route-landmark navigation is implemented or tested.
- **Track B:** PR #109 post-merge Lantern Run workflow `52485410438` completed successfully. PR #113 adds a minimum eight-move escape-score guard and regressions for impossible one- and seven-move escape states; its dedicated workflow is pending.
- **Validation:** PR #112 JavaScript workflow `52485502322` passed and PR #112 was squash-merged to main as `7bec8a2d48defc69aa930298b4849e5c02f85fa4`. Main JavaScript and Pages post-merge workflows `52710312910` and `52710312971` were queued at inspection. No local Node/Playwright, physical Android, or cold browser-restart/offline test was performed.
- **Next:** Iron Crown — merge the discovery visibility regression only after the complete JavaScript + Chromium workflow passes; keep route-landmark navigation, physical Android and cold-offline recovery gates open. Lantern Run — merge PR #113 only after all deterministic, progress, UI/storage/interaction and Chromium stages pass.


### 31 Dec 2026 — discovery visibility test correction

- **PR:** #114, branch `test/discovery-landmark-visibility-2026-12-30`.
- **Observed failure:** The first Chromium run (#52710516193) passed syntax and all focused Node tests, then failed the browser assertion that no undiscovered labels remained after changing localStorage and reloading.
- **Cause:** The test reused one browser page and manually replaced localStorage before reload. The app's pagehide save wrote the old in-memory campaign state back over the test fixture. The test therefore did not reliably exercise the intended restored position.
- **Correction:** Commit `1148f3b25f1bc0b7e4e6336b339b578bea53aaa6` isolates the near, far and discovered-save scenarios in three independent browser contexts. Each fixture is installed before its page's first navigation, avoiding pagehide overwrite between scenarios.
- **Validation:** Updated PR workflow #52933485295 passed JavaScript syntax and focused Node tests; Playwright Chromium installation was in progress at the latest inspection, with the real Chromium smoke test still pending. Do not merge until the complete workflow succeeds.
- **Track B:** Lantern Run PR #113 is merged. Its post-merge workflow #52710553210 completed successfully. A docs-only hand-off was committed to `sidegame/lantern-run` as `ca85c435e37019f3a5b2e258bca853d3b47bed05`; its workflow #52933513321 was queued.
- **Release limits:** No physical Android, screen-reader or cold browser-restart/offline test was performed. Route-landmark navigation remains unverified; this discovery visibility test does not close that criterion.
- **Next:** Wait for #52933485295. If Chromium passes, review and merge PR #114. If it fails, use the new job log to correct the fixture without changing production discovery rules. Verify #52933513321 before treating today's Lantern Run documentation check as green.


### 1 Jan 2027 — post-target verification and two-track hand-off

- **Fresh audit:** Rechecked repository metadata, current main, branch inventory (all returned pages), open PRs, recent commits, coordination documentation, PR #114, and Issues #5/#7 with their comments. Repository default branch remains `main`; the only open PR found before today's merge was #114.
- **Iron Crown PR #114:** The corrected discovery-landmark test was reviewed. Its latest head `b0d0aa07f96d72571bf44eaa339ccd34d110c4ba` had a completed successful JavaScript workflow #52933555648. Job steps passed syntax, focused Node tests, Playwright/Chromium installation, and the real Chromium campaign smoke test. No review submissions or unresolved review threads were returned. PR #114 was squash-merged into main as `c8fb8a70eb55042bf14374a4495096684670deed`.
- **PR #114 scope:** Tests cover an undiscovered landmark within the discovery radius, no undiscovered labels when distant, and persistence of a discovered King's Watch after restoring a save far away. The test fixtures are isolated in independent browser contexts to avoid pagehide overwriting localStorage. This is discovery-marker visibility coverage only; it does not prove route-landmark navigation.
- **Post-merge status:** A push-triggered workflow lookup for merge commit `c8fb8a70eb55042bf14374a4495096684670deed` returned no workflow runs, and the combined commit-status endpoint returned no status entries. Do not describe a separate post-merge main workflow as passed. The PR-head full Chromium workflow did pass.
- **Issue #5:** Keep open. The updated acceptance list still has route-landmark navigation/visibility, physical Android validation, and cold browser/app restart while offline outstanding. Existing warm-cache offline reload is not equivalent to cold offline recovery.
- **Issue #7:** Keep remaining loyalty producers deferred until their real campaign actions and replay-safe commit points exist. Do not add artificial buttons or a parallel relationship system.
- **Track B:** Re-audited the actual nested game at `side-game/lantern-run/` on `sidegame/lantern-run`; the repository-root README on that branch is Iron Crown's, so the side game is the nested project, not the branch root. Four deterministic 5×5 ruins, state validation, hints, scoring, progress storage, keyboard/touch controls and Chromium smoke coverage remain the documented scope. Lantern Run workflow #52933513321 completed successfully; all deterministic state, progress, UI contract, storage fallback, UI interaction, Chromium installation and real Chromium smoke steps passed. No new gameplay defect was demonstrated, so no gameplay change was made.
- **Limitations:** No local checkout/Node execution, physical Android, physical screen-reader, or true cold browser-restart/offline test was performed in this run. Chromium mobile emulation is not physical-device validation.
- **Target status:** The 31 Dec 2026 target date has passed. Treat it as a completed target date, not a future promise. Continue with a post-target stabilization/demo-readiness phase; do not claim every release gate is complete.
- **Next:** Iron Crown — run/verify mainline checks after the merge and address only remaining route/device/offline acceptance with observable evidence. Lantern Run — preserve the four-ruin scope and continue targeted accessibility/state-integrity checks only when a reproducible defect or high-value improvement is demonstrated.


### 2 Jan 2027 — post-target stabilization and two-track hand-off

- Fresh audit: Rechecked repository metadata, main, coordination documentation, open PRs/issues and their latest comments, recent commits, and branch inventory. The current main baseline before this hand-off was b0a196799a495f5544e7925e28e5874c0365cdd0. Older world/battle branches remain divergent and overlap integrated campaign files, so no wholesale merge or destructive cleanup was attempted.
- Iron Crown PR #115: Documentation-only hand-off passed JavaScript workflow 53111383883 and was squash-merged to main as b0a196799a495f5544e7925e28e5874c0365cdd0.
- Mainline after PR #115: JavaScript checks 53270436549 and GitHub Pages deployment 53270436570 both completed successfully for the new main commit. Discovery landmark browser coverage remains PR-head evidence from #114 full workflow 52933555648; no physical Android or cold browser-restart/offline test was performed.
- Issue #5: Keep open. Discovery-marker visibility and active route-line visibility have browser coverage. Route-landmark navigation, physical Android validation and cold offline restart remain unverified. Warm-cache offline reload is not equivalent to a cold offline restart.
- Issue #7: Keep remaining loyalty producers deferred until the corresponding real gameplay actions and replay-safe commit points exist. Do not add artificial actions or a parallel relationship system.
- Track B PR #116: The documentation-only Lantern Run hand-off passed workflow 53111387058 and was squash-merged into sidegame/lantern-run as 0b03a099b24c9e616d5fa23d55532e4ca4c12df9. Its post-merge workflow 53270441923 was still running at this hand-off.
- Lantern Run audit: The actual project is nested at side-game/lantern-run/ on sidegame/lantern-run. The four deterministic 5×5 ruins, state guards, safe BFS hints, minimum eight-move scoring invariant, progress storage and keyboard/touch UI remain intact.
- New Lantern Run finding: validActiveState accepted an unfinished state positioned directly on the exit or a hazard. Such a state is impossible in normal play because both cells immediately end a run. PR #117 (branch sidegame/lantern-terminal-cell-guards-2027-01-02) added fail-closed validation and exhaustive tests over every terminal cell in all four layouts. Commits: f00fcce776801ee31b5e828e6d202e96a6fa2d06 and eee6783719966dd94a2ece4b7854583de1b21e61. Its complete workflow 53270499902 passed, and PR #117 was squash-merged into sidegame/lantern-run as 71b2f105d2ee23b527be5c658f0abcd4355cb09. Earlier push workflows 53270483483 / 53270496357 also passed; post-merge workflow 53270441923 was still running at this hand-off.
- Limitations: No local checkout/Node run, physical Android, physical screen-reader, or true cold browser-restart/offline test was performed in this session. GitHub Actions real Chromium runs are automated browser evidence only.
- Next: Iron Crown — complete remaining route-landmark acceptance and obtain device/cold-offline evidence; keep save v14 and cache v27 stable. Lantern Run — verify post-merge workflows 53270441923, 53270585392 and the development-log workflow; preserve the four-ruin scope.
