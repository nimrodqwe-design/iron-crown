# Campaign Resource, Storehouse and Time Contract

**Status:** finite gathering merged 25 Nov 2026; settlement storehouse vertical slice merged 29 Nov 2026 through PR #66 (main commit 4989795e171f89b77912ab15668abbf284911648). PR, push and post-merge JavaScript/Node/Chromium checks passed.  
**Save schema:** v13.  
**Owner:** Campaign lead developer. The world catalogue remains immutable; js/core/campaign-resources.js owns every mutable resource quantity.

## Static catalogue and campaign state

js/data/world.js remains the source of immutable site identity, coordinates, resource type, nearest settlement, availability label and description. The 12 existing resource-site IDs and coordinates are unchanged. Silverkeep Trade Yard is inspection-only, not a harvest node.

Campaign state owns:
- resourceStock: site ID → remaining integer units.
- rawMaterials: material type → carried integer units.
- settlementStores: eligible settlement ID → material quantities.

Only existing settlements with kind "town" or kind "castle" receive storehouses. Each is independent. Villages and unknown IDs have no storehouse. Equipment inventory, general supplies and aggregate troops remain separate.

Initial site stock derives from availability: Abundant 24, Steady 18, Seasonal 12, Valuable 15, Limited 6, Busy/trade 0. Gatherable keys are grain, timber, fish, stone, salt, reeds, iron, ore and wool. Carried capacity remains 99 per material.

## Gathering rules

A successful gather requires a known gatherable site, distance ≤45 map units, no travel or active battle, positive stock and free carried capacity. It takes up to 3 units, advances campaign time by 60 minutes, consumes site stock and adds the same quantity to the matching carried material. A final partial batch is allowed. Rejected actions mutate nothing. Stock does not regenerate.

## Settlement storehouse transaction

The same campaign-resources.js module is the sole writer and sanitiser for site stock, carried raw materials and settlement stores.

- **Eligibility:** the party must be at the named town/castle (state.current matches), not in free-roam, not travelling and not in an active battle.
- **Capacity:** 120 units total per settlement, shared across all material types.
- **Transfer:** one known material and one direction per action; integer amount 1–10.
- **Deposit:** move units from carried rawMaterials into that settlement's storehouse. Reject if carried quantity is insufficient or aggregate storehouse capacity would be exceeded.
- **Withdraw:** move units from that settlement's storehouse into carried rawMaterials. Reject if stored quantity is insufficient or the 99-unit carried cap would be exceeded.
- **Time:** each successful transfer advances 30 campaign minutes. Rejected transfers consume no time.
- **Atomicity:** validate settlement, phase, material, amount, source quantity, destination capacity and time service before changing quantities. A rejected operation leaves carried materials, stored materials and campaign time unchanged.
- **Isolation:** one settlement's store never changes another settlement's store. No gold, prices, crafting, production, regeneration, encumbrance or resource quest rewards are introduced.

## Shared time

js/core/campaign-time.js is the shared day/minute advancement API. Travel ticks, tavern rest, two-hour camp rest, camp training, gathering and storehouse transfers use the same rollover logic. Fractional travel minutes are preserved.

## UI

The existing settlement activities panel exposes a compact storehouse section only at towns and castles. It shows each material's carried and stored quantity, aggregate storehouse capacity, a material selector, a bounded amount field and deposit/withdraw actions. The service, not the UI, enforces all eligibility and transaction rules. Narrow-screen controls remain inside the existing scrollable settlement panel.

## Save v13

Save v13 persists resourceStock, rawMaterials and settlementStores. Version 12 and older saves receive empty stores for each known town/castle while preserving existing carried materials, site stock, gold, troops, roster, party, battle checkpoint, payment day and replay ledgers. Load drops unknown settlements/materials, excludes villages, clamps carried quantities to 0–99 and enforces the 120-unit aggregate store capacity in stable material-key order. Newer saves remain untouched. The service-worker shell cache advances to v24 so the updated state, save, resource and UI scripts are fetched together.

## Validation

Node coverage includes town/castle eligibility, settlement isolation, deposit/withdraw round-trip, per-material carried capacity, aggregate store capacity, transfer limit, travel/free-roam/battle gates, rejected-action no-mutation, failed time advancement, day rollover, malformed-save sanitisation and v12→v13 migration. The real Chromium smoke path deposits and withdraws through the settlement panel, verifies 30-minute costs, rejected actions, save v13 and reload persistence. Physical Android and cold browser-restart/offline cache validation remain separate release checks.


## Kingsbridge patrol provisioning objective — 30 Nov 2026

The first campaign objective that consumes settlement-stored materials is deliberately narrow.

- **Objective:** Provision the King's Road patrol at Kingsbridge.
- **Eligibility:** The player must be at Kingsbridge, not travelling, and not in an active campaign battle.
- **Cost:** 4 Grain and 2 Fish from the Kingsbridge storehouse.
- **Time:** 60 campaign minutes, charged only on successful completion.
- **Reward:** 5 campaign supplies, added to the existing supplies balance.
- **Completion:** `kingsbridge-patrol-provisions` is recorded in `state.completedCampaignObjectives` and persisted in save v14.
- **Exactly once:** A completed objective is rejected after reload without another material deduction, time advance or reward.
- **Single writer:** `campaign-resources.js` validates and consumes stored materials; the objective module owns the objective completion flag and reward.
- **Atomic rejection:** Missing materials, wrong settlement, travel/battle phase, invalid time service or full supplies leave objective completion and material quantities unchanged.

No generic quest framework, market price, crafting, production or second inventory was introduced.
