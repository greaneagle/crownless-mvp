# Phase 12 validation

## The 6.0.0 baseline

P12-00 records the starting point only. Its instruments observe existing state; they do not
change a rule, number, look, screen, save or pack.

### Battle timing

`g.timing` is created with each fought battle and is exposed by the tactics, parity and duel
labs. Debug builds add its compact line to the battle report's **More** section. It records:

- first contact, first casualty, decisive moment, first rout and end;
- each side's attempted, landed, blocked and geometry-missed attacks, damage per landed attack,
  and two- and three-target blows;
- casualties in their trailing ten-second window, morale-state changes, reserve or external-party
  arrivals, and the maximum active count against the configured cap.

An ended fight with no attack in reach keeps first contact and first casualty as `null`.

| Short instrument check | 6.0.0 observation |
|---|---|
| Seeded looter duel, masher, seed 1 | first contact 1.50 s; first casualty/end 2.86 s; 3 allied and 2 enemy attempts; peak 2/40 |
| Tactics lab, one seed | completed 10–29 s examples; timing is now present in every result row |
| Parity lab, one seed | completed five scenarios; fought timing is now present in every scenario row |
| Duel lab, one seed | completed the nine default pilot/opponent rows; timing is now present in every row |

The required multi-seed timing matrix (10/25/50/100 at caps 100 and 200, parity 40 and big,
siege 10, and duels 40) remains to be run as the Phase 12 baseline measurement. It is not a
night run and needs to be completed before a tuning task relies on a comparison.

### Early game, travel and sight

| Instrument | Scope recorded |
|---|---|
| `npm run early-game` | Six kingdoms, five origins, casual and careful pilots, three seeds and 30 days by default. Rows give defeats by day 3/7/30 and enemy troops, retreats, gold, soldiers, first win and recovery days. |
| `npm run travel-lab` | Named settlement pairs at Normal and Fast, game hours, real seconds, food, wages, contacts and party-kind speeds on grass, forest and hills. |
| `npm run sight-lab` | Company radius at day/night, forest and hills, Pathfinding 0/5/10, Mara, scout and horse. |

Spot checks: Stonebridge → Eastwatch takes about 3.06 game hours and 3.10 real seconds at
Normal; base sight is 12 map units, night and sight into forest are 7.2, hills are 15.6,
Pathfinding 5/10 are 14.4/16.8, Mara is 13.8, a scout 18, and a horse 13.2.

The full early-game, progression, economy, campaign-bot, Prototype G, landed and deployment
matrix has not yet been run. Record its output here before using it as a comparison.

### Owner M0 — pending

The owner has **not yet played 6.0.0**. This is intentionally still pending, not inferred from
headless results.

When the owner does the phone and desktop M0 session, record observations for:

1. A contract battle, lair, big battle, siege, tournament and a week of travel.
2. Combat pace; travel pace; sight; night; map scale; clock; progression feel.
3. Command and personal-fighting balance, recovery after losses, and what was missed.

### Deferred night run

The owner must explicitly approve these long checks: the full slow suite, three-seed 30-year
`long-run`, and 80-seed `tactics-lab`. They have not been started.

### P12 task baseline review

P12-01 through P12-23 were read against the 6.0.0 baseline on 2026-12-01. Their stated
starting behavior remains the reference for their future work; no task Brief was changed during
this tools-only task.
