# Crownless — Phase 13, authored narrative (preliminary)

_Written 2026-11-28 at build 5.19.0, from the owner's Phase 12 assignment (decision D-P12b). **Preliminary only:** a boundary and a direction, with no tasks, no version, no dates and no implementation decisions. It is planned in detail only when the owner authorises it, after Phase 12 (7.0.0) has made the underlying game more satisfying and stable. Nothing here is approved for building._

## 1. Why a separate phase

The owner agrees that Crownless would gain from richer authored personalities, individual characters, companion dialogue, regional lore and history, warmth and humour, and decided (2026-11-28) that this belongs **after** Phase 12:
- **Phase 11** built and validated the combat architecture.
- **Phase 12** improves the existing game: gameplay, presentation, progression and balance problems found in play.
- **Phase 13** enriches it with authored narrative, once the gameplay it describes is settled.

Writing for systems that are still being rebalanced would be written twice.

## 2. The direction

Use the **existing** dialogue, quest, character, companion, event, relationship and history infrastructure to give the world a stronger identity: the quest interpreter (`js/story.js`, `data/quests.js`, `data/dialogue.js`), companions (`data/companions.js`, `js/companion.js`, `js/retinue.js`), nobles' opinions and reasons (`js/nobles.js`), houses (`js/houses.js`), world events (`js/happenings.js`, `data/world_events.js`), the chronicle and records (`js/chronicle.js`, `js/soldiers.js`), regional news (`data/news.js`) and the town hubs (`data/town_hubs.js`).

Candidate content (examples, not commitments):
- Companions commenting on what actually happened in the campaign (a battle won, a soldier lost, a town visited).
- Nobles with distinct opinions and mannerisms expressed through authored lines.
- Regional variation in speech and customs; local traditions.
- Personal references to named soldiers and their real service records.
- Memorable local stories, eccentric characters, dry humour and occasional absurdity, without undermining loss or war.
- Regional history, old conflicts and families, and authored short adventures (the preliminary Phase 12 roadmap's area F candidates: family disputes, stranded travellers, lost letters, odd merchants, village emergencies, veterans asking for help, local mysteries, absurd bureaucracy).
- Social scenes at tournaments; companion conversations, motives and requests.

## 3. What it does not authorise

- Personality simulation, AI-generated dialogue, a complex new dialogue system, or any other major independent machinery. If a piece of writing needs a mechanism the existing infrastructure lacks, that mechanism is a separate proposal for the owner.
- The systems the Phase 12 plan **deferred** (a courtship subsystem, new enterprises, new contract kinds, a recap screen, a manpower pool) are **not** moved here automatically. Each needs its own owner decision and its own phase.
- A Phase 13 version number, release date or task list. None is assigned until the owner approves a detailed plan.

## 4. What Phase 12 keeps doing meanwhile

- The main story and its quests keep working (`gate-d-campaigns`), and no existing authored content is removed.
- Fixing unclear gameplay text, wrong descriptions and broken dialogue conditions is allowed in Phase 12; it is maintenance, not narrative enrichment.
- Phase 12's presentation work (records of soldiers, the Journal, the chronicle) keeps the data Phase 13 would write from: service records, milestones, opinions with reasons.

## 5. Questions for when it is planned

1. Which voices first: companions, nobles, or towns?
2. How much text is a reasonable size for the save and the content files (D-P9d allows up to 10 MB of save; content is not saved)?
3. Are the preliminary Phase 12 areas that were moved here (companion conversations, lore and whimsy, regional stories, authored adventures, tournament social scenes) still the right list after Phase 12's play?
4. Does any of it need a small extension of the quest interpreter (new condition words), and is that acceptable?
