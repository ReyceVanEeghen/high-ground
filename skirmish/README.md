# Skirmish on the tactics engine

This branch adds a **Skirmish** mode to the live game, built on main f043f13.
- The campaign is unchanged: its battle code is byte-identical to main.
- No file in `visuals/` or `tools/` is changed.

## What it adds (Map → Skirmish)
- **Engine:** combat runs on `engine/tactics.js`, with line of sight and spotting, ammunition supply from the HQ and depots, and orders (attack-move, hold, fall back, charge, dig in, formations).
- **Bases:** barracks, factory and supply depot, placed by clicking the ground. Buildings have hit points, and a destroyed depot cuts its supply.
- **Scoring:** three capture points and victory points (1600 each). Holding more points drains the enemy, and each squad lost costs 5. Artillery, siege engines and buildings cannot take points.
- **Enemy:** general 3 (`engine/general3.js`), which sees only what its squads see. Difficulty is set with `index.html?ai=easy|normal|hard` (default normal).
- **Eras:** WWII (Valdren), Roman, Napoleonic and Knights rosters, from `engine/eras.js`.

## Build
`index.html` at the repo root is the built page. To rebuild after main changes:

    git show origin/main:index.html > /tmp/main.html
    node skirmish/build.mjs /tmp/main.html index.html   # refuses if the campaign simulation would change

## Checks (run on this branch, Dec 16)

| Check | Result |
|---|---|
| `cd skirmish/engine && node --test *.test.js` | 71/71 pass |
| `cd skirmish/eras && node --test eras.test.js` | 29/29 pass (Knights crossbow rebalanced) |
| Proof battles inside the page vs Node | 10/10 identical |
| `node skirmish/checks/campaign-check.js <main index.html> index.html` | 60/60 levels identical (main afc1ef1) |
| `node tools/base/test.cjs` and `tools/base/page.cjs` on this page (Base Battle's own tests) | 21/21 and all pass, no page errors |
| Patch vs main afc1ef1 | `git apply --check` clean, 46 files, additions only |
| `skirmish/headless/side.js` (normal v normal, live map copy, fair order) | Player side 43/80 (54%) |
| `skirmish/headless/hvn.js` (hard v normal, live map copy) | 139/160 (87%) |
| `skirmish/headless/spam3.js` (Knights crossbow spam vs hard) | 0/30 (was 15/30) |
| Live page: 40 normal-v-normal + 20 hard-v-normal Skirmishes | 0 page errors; **player side 15/40 (38%), FAILS 45-55%**; hard 10/20 |

The browser checks use Playwright with Chrome and swiftshader. Edit the paths at the top of each script for your machine.

## Known open items
- **Live side bias is not fixed.** In the page, normal v normal is close to deterministic per era (player side wins WWII 1/10, Rome 4/10, Napoleonic 10/10, Knights 0/10). The headless copy of the same map and rules is balanced, so a difference between the page and the headless model remains. Next step: a seeded mirror replay in the page, diffing both sides tick by tick.
- Because of that, hard's live win rate (10/20) can't be judged yet; headless it is 87% on the same map.
- **Overlap with Base Battle (main afc1ef1):** both are base-building modes. Do not ship both screens. Keep one, and reuse this branch's engine (`engine/tactics.js`: sight, supply, fair order), AI (`engine/general3.js`) and era balance where they help.
- Building models are placeholder boxes.
