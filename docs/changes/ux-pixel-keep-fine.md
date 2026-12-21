# UX Pixel Keep Fine — change note

## State

- Branch is `codex/ux-pixel-keep-fine`, based on `35730b9` (8.11.0).
- The approved [menu lab reference](https://crownless-menu-lab.superpenny3.chatgpt.site/) is at source commit `db4ffe36`.

## Release notes

- The game uses Pixel Keep Fine across its menus and HUD. Major titles and short navigation labels use Pixelify Sans. Dialogue, actions, and character information use system text.
- The Art settings still choose the figures and scenery. Both scenery options use the same menus.
- Towns put Walk the streets and one current priority on the left, with local contacts and Leave town on the right. Company, hero, journal and services are further down the same screen. Places without walkable streets keep their settlement menu.
- The town priority uses the campaign’s story objective, contract payout, provisions or tournament. Contact buttons open the game’s existing conversations. Resuming the streets keeps the player’s position.
- Encounters emphasize Attack against hostile parties and Leave when the party is friendly. Dialogue separates replies from services when both are available.

## ROADMAP line

- Apply the Pixel Keep Fine interface across Crownless.

## Validation

- The targeted town flow passes in desktop Chromium and simulated landscape phones at 812×375 and 667×375. It covers the live streets, preserved position, local dialogue, the provisions shortcut, Company, the tournament shortcut, and a settlement without streets.
- The shared style test passes on desktop and phone across Art settings. It covers the title, Settings, Help, creator, town, trade, contracts, accounts, Journal, saves, party, dialogue, map, battle orders and results.
- The 667×375 phone run passes the encounter-to-battle flow. Larger text passes the key-screen checks at 667×375, 740×360, 844×390 and 915×412.
- All 1,352 Node tests and lint passed.
- The full browser run was stopped before completion. The separate layout and settlement run passed 69 tests, skipped six and reported seven map-message visibility failures. The map-message failure and the out-of-arrows message failure both reproduced on unmodified main in this environment.
