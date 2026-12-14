# Crownless — Phase 13, authored narrative (preliminary)

_Written 2026-11-28 at build 5.19.0, from the owner's Phase 12 assignment (decision D-P12b). Updated 2026-12-09 at build 6.22.0 to record the owner's direction for the guided opening. This is a preliminary roadmap. Detailed task planning starts after Phase 12 (7.0.0), when the owner authorises it._

_The opening's tasks and the owner's decisions (D-P13a to D-P13j, settled 2026-12-09): `docs/PHASE-13-PLAN.md`. They start after Phase 12 (7.0.0)._

_The rest of Phase 13 (the owner's answers to §6, D-P13k to D-P13o, 2026-12-14): `docs/PHASE-13-PLAN.md` §6, P13-06 to P13-V. It runs after Phase 14 (8.0.0)._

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

## 3. The guided opening and first story quest

Every new campaign begins with a short, required, playable rescue. The player learns how to use a town, recruit their first soldiers, travel on the map, and fight by doing those things for a reason. The rescue opens the main story. Give the player time to understand who needs help and why, then let them act. Teach one action at a time, when it helps with the immediate problem.

The opening begins with a local asking for help. Bandits took a wagon, and its driver never came home. A witness knows where they went. The player gathers a few recruits, rides to a nearby hideout, fights the bandits and frees the driver. The rescued driver hands over a sealed packet and names the person who should receive it. That contact is the next step of the main story.

### 3.1 What the player does

| Beat | What happens in the story | Guidance and when it ends |
|---|---|---|
| **Speak to the quest giver** | Someone in the starting settlement asks for help with the missing driver. The conversation introduces the emergency and points the player to the local recruiter or volunteers. | A short popup names the person to speak to and shows where to find them in the town interface. The player makes the conversation happen. If they try to leave before it, keep them in town and point them back to that person. |
| **Gather the first soldiers** | The player brings a small group of locals into the company. One of them saw where the bandits went and offers to guide the party. | Point to the actual recruit or enlist action and show how many soldiers are needed. Keep the town exit gated until the company is ready. Make the required recruits reliably available and affordable, including for origins that already bring followers. |
| **Ride to the rescue site** | The guide names the nearby hideout and tells the player how to reach it. | Mark the destination and let the player choose it on the map. Give them room for reasonable route variation. If they stray too far, stop the party, explain where to go, highlight the destination and ask them to click or tap toward it. The player resumes travel with that input. |
| **Fight the bandits** | The party reaches the hideout and fights to free the driver. The guide can give a simple reason to hold the recruits together and then send them in. | Put the enemy in sight from the start on a compact field. Introduce movement, attack, block and one basic troop order as each becomes useful. The player fights this encounter in person. Auto-resolve is unavailable for this tutorial encounter. |
| **Free the driver and receive the packet** | The driver explains that the bandits searched the wagon for the sealed packet. They hand it over and name the person and settlement where it should go. | Update the Journal and mark the destination as soon as the rescue concludes. Lift every tutorial restriction there, before the player chooses where to ride next. |

Use the guide's voice where it fits. The first recruit can tell the player what they saw and call them back if they take the wrong road. Keep prompts brief and tied to the action available on screen. Directions must also be clear in the interface if the player forgets a line of dialogue. After an attempted departure or a wrong turn, repeat the reminder only when it is needed again.

### 3.2 The handoff to the free campaign

- The Journal's active objective names both the recipient and their settlement. The current **Where you stand** view should surface the same objective, and the map should mark the named settlement. The player should be able to find it again after saving, reloading or doing unrelated work.
- In the Valedorn example, the driver says, “Elder Maren in Stonebridge knows who sent this. Take it to her.” The next objective reads **Take the sealed packet to Elder Maren in Stonebridge**. Speaking to Maren advances the charter story. The same handoff works with the local contact elsewhere.
- The packet is a concrete story lead. The follow-up conversation should recognise what the player brought and explain what it means or who can act on it. During detailed planning, reconcile this handoff with *A Stranger's Wage* and *The Broken Seal*. The current story already has a charter fragment and a courier packet the player must recover. Decide how the rescue's packet relates to those clues so the player is never sent to recover evidence they already carry and later story choices still make sense.
- The player can follow the lead immediately or leave it in the Journal and go anywhere. The handoff has no tutorial deadline. It does not keep the player in town, correct their route, force a conversation, or interrupt unrelated play. Keep the packet and its objective available so the player can resume the story later.

### 3.3 One opening for every starting area

Use one quest flow and one set of rules across all starting areas and origins. Use the existing regional story roles where they fit. Each start supplies the local settlement, quest giver, recruiter or volunteers, recruit types, guide, rescue site, rescued person, and packet recipient and destination. The dialogue, guidance popup, Journal and map must agree about those local names and places. A valid start needs reachable places and people at every required beat.

Oakford, the old mill and Elder Maren in Stonebridge are the Valedorn example. The other starts use their own people and places. Local troops, equipment and origin advantages can change the company the player brings into the same rescue. At detailed planning, decide which existing origin scenes fit into this opening and where their benefits are granted. A player who starts with followers should learn the recruitment step without receiving a second starting company.

### 3.4 What to work out after Phase 12

- Review the existing quest and dialogue interpreter, regional casting, origin opening quests, Journal summary and map markers. Work out what they can already express and what small additions the required guidance needs.
- Choose local casts and rescue locations for all current starts. Decide whether the packet goes to the first quest giver or a different contact in each region. Tie that decision to the charter story before writing the final dialogue.
- Decide the recruit count and how existing origin followers count, how far the player may stray, and how the first fight teaches each control on desktop and phone. Keep the required part to the first town visit, the short ride and the single fight through the rescue.
- Define how a loss, retreat or reload returns the player to a playable attempt. The player needs a way to finish if recruits are hurt, money runs low, or a guide cannot speak. The opening must neither strand the player behind an exit restriction nor grant recruits, rewards or the packet twice.
- Plan checks across every starting kingdom and origin. On desktop and landscape phone, check an attempted early departure, a wrong route and the corrected click or tap, the first manual fight, and the rescue handoff. Check save and reload during the opening and after the rescue. After the rescue, ride away from the contact and do unrelated work, then come back and continue the story from the Journal. The success test is that a new player can complete the opening without outside instructions and knows what to do next even if they choose to do something else.

## 4. What it does not authorise

- Personality simulation, AI-generated dialogue, a complex new dialogue system, or any other major independent machinery. If a piece of writing needs a mechanism the existing infrastructure lacks, that mechanism is a separate proposal for the owner.
- The systems the Phase 12 plan **deferred** (a courtship subsystem, new enterprises, new contract kinds, a recap screen, a manpower pool) are **not** moved here automatically. Each needs its own owner decision and its own phase.
- A Phase 13 version number, release date or task list. None is assigned until the owner approves a detailed plan.

## 5. What Phase 12 keeps doing meanwhile

- The main story and its quests keep working (`gate-d-campaigns`), and no existing authored content is removed.
- Fixing unclear gameplay text, wrong descriptions and broken dialogue conditions is allowed in Phase 12; it is maintenance, not narrative enrichment.
- Phase 12's presentation work (records of soldiers, the Journal, the chronicle) keeps the data Phase 13 would write from: service records, milestones, opinions with reasons.

## 6. Other questions for when it is planned

1. Which voices first: companions, nobles, or towns?
2. How much text is a reasonable size for the save and the content files (D-P9d allows up to 10 MB of save; content is not saved)?
3. Are the preliminary Phase 12 areas that were moved here (companion conversations, lore and whimsy, regional stories, authored adventures, tournament social scenes) still the right list after Phase 12's play?
4. Does any of it need a small extension of the quest interpreter (new condition words), and is that acceptable?
