# IRON CROWN — Development Foundation

## Architecture

IRON CROWN uses a lightweight, browser-native engine layer. It is deliberately not tied to a large external game framework, keeping the current map prototype fast, installable and offline-capable.

```text
index.html
styles/
assets/
js/
  engine/       shared runtime and module infrastructure
  core/         campaign state and persistence
  data/         content definitions, separate from behaviour
  systems/      gameplay domains, added as working features
  ui/            reusable interface components
  game.js        campaign composition / module entry point
mods/            future community extensions
docs/
```

### Engine services

- **Module manager** — registers modules, checks dependencies, starts them in dependency order and stops them in reverse order. Duplicate IDs, missing dependencies and dependency cycles are rejected.
- **Event bus** — systems publish and subscribe to named events rather than importing each other's implementation. A handler can unsubscribe using the function returned by `on`.
- **Registry** — shared typed catalogues for content such as items, quests, NPC definitions and locations. Duplicate entries are rejected.
- **Core state and save** — campaign state remains authoritative and save data is validated and migrated independently of presentation.
- **Future services** — time, input, rendering, audio, pathfinding and UI are added when a real system needs them, not as empty placeholder files.

### Module contract

A gameplay module registers before engine startup:

```js
IronCrownEngine.registerModule({
  id: "economy",
  version: "1.0.0",
  dependencies: ["inventory"],
  start(services) {
    services.events.on("shop:purchase", data => {
      // Apply economy rules through the campaign state API.
    });
  },
  stop() {
    // Release listeners and other resources when applicable.
  }
});
```

Modules receive only shared services. They should expose intentional APIs and communicate through events or registries; avoid reaching into another module's private variables. Keep dependencies one-directional and small. Do not make every system depend on every other system.

The current campaign runs as the first registered module. This establishes the boot path without rewriting the working campaign simulation.

## Mods strategy

A mod directory is reserved, but external mod execution is **not enabled**. The first mod format should be declarative data (JSON) for items, locations, dialogue, quests and balancing. Later, a versioned extension API can allow reviewed JavaScript modules. Do not execute arbitrary downloaded scripts, use `eval`, or let mods directly overwrite save data. Mods need IDs, version compatibility, dependency declarations, validation and a clear load order. Multiplayer or competitive play would need stricter server-side validation.

## Current structure

- `index.html` — application shell and script order.
- `styles/main.css` — map and interface styling.
- `js/engine/` — module manager, event bus, registry and engine facade.
- `js/characters/` — named roster, recruitment, party, loyalty and campaign-battle adapters.
- `js/battle/` — authoritative battle simulation.
- `js/game.js` — campaign composition and current map/settlement behaviour.
- `js/data/world.js` — settlement and discovery definitions.
- `js/core/state.js` — initial campaign state and save schema version.
- `js/core/save.js` — local save/load, validation and recovery copy.
- `sw.js` — service-worker cache and offline entry point.
- `manifest.webmanifest` — install metadata.
- `icon.svg` — application icon.

## Save-data contract

Browser save key: `ironCrownSave`. Current schema version: **12**.

The saved state includes current settlement/free-roam position, gold, aggregate troops, health, day/time, camp status, supplies, discoveries, noble-house standing, completed audiences, the named-character roster, ordered active-party IDs, a bounded resolved-battle ID ledger, a bounded resolved non-battle campaign-event ID ledger, finite per-site resource stock and bounded raw-material quantities. New fields must receive safe defaults when loading older saves. Increment the schema version and add an explicit migration when a change cannot be safely defaulted.

Rules:

1. Preserve the save key and existing settlement/discovery IDs.
2. Validate loaded values and clamp numeric values to sensible bounds.
3. Keep a damaged save as a recovery copy before starting a fresh state.
4. Save after meaningful campaign changes and when the page is hidden or closed.
5. Test old-save migration and save/load round trips whenever the schema changes.

## System boundaries

Gameplay domains should be independent where they own distinct rules:

- **World and settlements:** locations, travel, terrain, town visits and ownership.
- **Economy and inventory:** item definitions, stock, prices, buying, selling and equipment.
- **Characters:** NPCs, companions, dialogue and relationships.
- **Quests:** objectives, progression, rewards and quest events.
- **Politics:** factions, noble houses, reputation, diplomacy and wars.
- **Warfare:** parties, recruitment, battles, sieges and garrisons.
- **Progression:** skills, perks, titles and long-term legacy.
- **UI:** panels and views; it displays state but does not own gameplay rules.

These are target boundaries, not a demand to create empty files immediately. Implement each as a complete vertical slice, then extract it into its own module once its behaviour is stable.

## Compatibility and quality checks

Before each update:

- Fetch the latest default-branch source before editing.
- Preserve existing IDs and save compatibility.
- Check script load order and service-worker precache paths.
- Run JavaScript syntax checks and focused logic tests.
- Review the diff for accidental deletion and duplicate event handlers.
- State clearly what was tested. Syntax checks are not browser or device tests.

## Current limitations

Travel still uses straight-line interpolation and terrain speed is a coarse prototype heuristic. Hostile encounters now use a player-controlled battlefield renderer backed by the authoritative simulation, with pause/resume and versioned checkpoints; named companions participate through persistent IDs and wounded companions recover at camp. Wilderness discovery and camp training now emit loyalty events for the exact active named party, with campaign-owned IDs and a save-persisted replay ledger. Faction diplomacy, territory ownership, finite gathering is now available at 11 non-trade resource sites; production, market pricing, stock regeneration and settlement ownership remain unfinished. The engine infrastructure is in place; gameplay domains will continue to be extracted incrementally rather than through a risky full rewrite.


## Performance pass

- HUD values are only written to the DOM when their displayed text changes, avoiding redundant updates during travel.
- Travel animation stops scheduling frames while paused and restarts on resume.
- Map dragging coalesces pointer movement into at most one SVG view transform per animation frame.
- The service-worker shell cache is versioned to v23 so updated clients can refresh cached assets.

These are targeted reductions in unnecessary work, not a measured FPS claim. Browser profiling and real-device testing remain required before publishing performance figures.


## First settlement economy slice

The settlement visit action now opens an activity panel for the current location. The first playable services are buying five supplies for ten gold, selling five supplies for five gold, recruiting one soldier for ten gold at towns and castles, and paying five gold for a one-hour tavern rest that restores up to fifteen health. Gold, supplies, troops, health and campaign time use the existing campaign state and save system; troop counts are already included in save data. Prices are fixed prototype values, and the marketplace is not yet driven by settlement prosperity or stock.


## Blacksmith integration repair

The town interface now loads the item catalogue before the campaign module and includes the blacksmith purchase controls and inventory list expected by the campaign code. The catalogue uses the weapon, armour and offhand slots required by save schema v4. The service-worker shell cache is v10. Equipment bonuses are displayed, but remain informational until a battle-resolution system is implemented.

## Roaming parties and encounters
- The campaign map now shows distinct coloured roaming groups: red bandits, blue rival patrols, and green independent merchant caravans.
- Hostile groups resolve a non-graphic encounter when the player reaches their map vicinity. Outcomes use troop count and equipped bonuses, changing troop count, health, and gold.
- Neutral caravans never attack and provide a small supply bonus once encountered.
- Cleared hostile groups and met caravans are persisted in save schema v6; v5 saves migrate with empty encounter histories and an empty named-character roster while preserving existing campaign fields.
- Encounter checks currently occur at the end of a travel order, not continuously along the route. Party markers are fixed map encounters in this prototype, not autonomous moving AI.


## Demo-world resource map layer — reconciled 16 Nov 2026

The existing campaign map now has a declarative resource-site catalogue and informational map presentation. The catalogue contains 12 named sites across grain, timber, fish, stone, salt, reeds, iron, ore, wool and trade categories. Each record includes a stable ID, map coordinate, nearest settlement ID, availability label and description.

### Data integrity
- Settlement IDs and resource-site IDs are checked for duplicates.
- Resource types and availability labels are checked against explicit allowlists.
- Every nearest-settlement reference must resolve to an existing settlement.
- Coordinates must be finite and remain within the 1600 × 1000 map bounds.
- Larkspur Sheep Runs must resolve to larkspur; Silverkeep Trade Yard must resolve to silverkeep.
- Resource records are frozen individually and as an exported catalogue.

### Map interaction
- Resource markers are labelled, keyboard-focusable SVG buttons with Enter/Space activation.
- The category selector filters markers and announces the visible/total count.
- The inspection panel shows description, type, availability and nearest settlement; Escape closes it and focus returns to the map wrapper.
- Resource markers do not start map dragging or off-road destination selection.
- Region landmarks are non-interactive and do not intercept map input.
- Service-worker shell cache is v13 and retains the campaign roster module from save v6.

This increment is intentionally informational. Gathering, production, inventory stock and resource persistence are not added here; those require a separate authoritative campaign economy design. Automated catalogue and UI-contract checks are included. Browser, Android-sized viewport, save/load and offline runtime checks have not yet been performed.


## Campaign roster and save schema v6

The campaign state now owns a persistent named-character roster manager. Generic soldiers remain an aggregate troop count; existing troop totals are not converted into fictional individual records. Roster snapshots carry a campaign token, monotonic character IDs and monotonic event IDs.

Save version 6 persists the roster snapshot. Version 5 saves migrate to an empty roster while preserving existing campaign values, including location, gold, troops, inventory, discoveries and encounter history. Saves from a newer version are left untouched. The roster module is loaded before campaign state and included in service-worker shell v14.

Automated Node tests cover campaign-scoped IDs, event-sequence continuity, legacy roster snapshot restoration, v5 migration, save/restore, newer-version protection and named-recruit identity. Named settlement recruitment is now implemented at Kingsbridge, Highcourt and Silverkeep through the existing pricing service and authoritative campaign gold/roster; generic soldiers remain aggregate. Live loyalty events, active-party membership and battle participant integration remain future work. Browser, mobile, local-storage browser runtime and offline-launch checks have not yet been performed.


## Named settlement recruitment — merged 17 Nov 2026

PR #17 adds three persistent named candidates: Mara Venn at Kingsbridge, Iven Rook at Highcourt and Sella Quill at Silverkeep. The settlement panel shows each candidate only at their assigned location. The existing recruitment service determines the price; the campaign adapter writes to the save-v6 character roster and deducts from authoritative campaign gold. Optional `candidateId` metadata prevents duplicate recruitment after reload. Specialist roles are supported. Generic soldier recruitment and aggregate troop counts are unchanged.

The service currently receives a neutral reputation baseline of 50 because the campaign has no authoritative reputation field yet. GitHub Actions run 44051187245 and post-merge main run 44051514383 passed syntax and all nine Node test files. Browser/mobile/save-load/offline runtime testing remains outstanding.


## Daily companion pay — 24 Nov 2026

The Company panel now supports one daily wage payment for active named companions. The service charges 5 gold per active named character, rejects travel/battle/empty-party/insufficient-funds/repeat-day cases, and emits the existing `troops:paid` loyalty event. The campaign persists `lastCompanionPayDay` in save v11; v5–v10 migration defaults safely and preserves an existing validated v10 field. Generic soldiers remain aggregate. Automated service, UI-contract and save migration tests cover the new action. Real browser/mobile/offline runtime testing remains outstanding.


## Finite resource gathering — 25 Nov 2026

The 12 existing map resource sites now use campaign-owned finite stock. Eleven sites are gatherable; Silverkeep Trade Yard remains a non-gatherable trade location. Stock defaults from the immutable availability label, while raw materials are stored separately from equipment inventory and supplies. A gather action takes up to three units, requires proximity within 45 map units, advances campaign time by one hour, and respects a 99-unit capacity per material. Save v12 persists site stock and raw materials; v11 and older saves receive safe initial values. The shared campaign-time service now handles travel, tavern rest, camp rest, training and gathering rollover. See `docs/CAMPAIGN_RESOURCE_CONTRACT.md` for the full contract and validation scope.



## Settlement storehouse — 29 Nov 2026

The campaign resource service now owns three related mutable quantities: finite site stock, carried raw materials and independent settlement storehouses. Existing towns and castles receive a 120-unit aggregate store; villages do not. The existing settlement activities panel allows 1–10 unit deposit/withdraw transfers, each costing 30 campaign minutes. The transaction validates location, travel/battle state, material, source quantity and destination capacity before advancing time and mutating quantities. Rejections are no-ops. Save schema v13 migrates v12 and older campaigns to empty known-settlement stores while preserving existing raw materials and other campaign state. The service-worker shell cache is v24. Full acceptance rules and test boundaries are in docs/CAMPAIGN_RESOURCE_CONTRACT.md.
