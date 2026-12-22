# UX-DOCK · Town and campaign navigation

- Branch is `codex/ux-dock-town-navigation`.
- Reference is the approved Pixel Keep Fine Menu Lab.
- The town entrance uses an illustration drawn by the existing town art kit. Villages and forts without playable streets use their own map landmark.

## Release notes

- The fixed campaign dock opens Town, Road, Company, Hero and Journal. It stays out of the way during active movement and fighting. A paused battle can open read-only overviews and resume from the same state.
- The town landing shows its illustration and name, Walk the streets, the four main contacts, Leave town, and the current priority without scrolling. More in town opens short pages for services and people. Long event details can scroll within their own panel.
- Company shows your captain’s portrait, troop counts, food and purse. View soldiers opens the existing portrait roster and individual soldier profiles, with the original grouping for large companies.

## ROADMAP line

- Add a fixed campaign dock, a compact town landing and a separate company overview.

## Validation

- The final 10 focused Chromium checks passed across desktop and landscape phone. They cover the 667×375 town layout with Larger text, the illustrated entrance, the dock, guide access, the portrait roster, the paused-battle return, and the opening and side-quest flows.
- Lint and all 1,398 Node tests passed.
- The full browser run was interrupted after timeouts under concurrent testing. The affected adventure and allegiance flows passed on rerun.
