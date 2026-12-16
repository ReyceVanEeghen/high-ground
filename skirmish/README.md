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

## Checks (all run on this build)

| Check | Result |
|---|---|
| `cd skirmish/engine && node --test *.test.js` | 71 pass |
| Proof battles inside the page vs Node | 10/10 identical |
| `node skirmish/checks/campaign-check.js /tmp/main.html index.html` | 60/60 levels identical |
| `skirmish/checks/live20.mjs` | 20 full live Skirmishes, 0 page errors (Dec 15); one Knights rerun on f043f13, 0 errors |
| `skirmish/headless/tour3.js` | AI-vs-AI matches average 8.4–9.6 min in all four eras |
| `skirmish/headless/spam3.js` | Artillery spam wins 0–1/30 against hard |

The browser checks use Playwright with Chrome and swiftshader. Edit the paths at the top of each script for your machine.

## Known open items
- Hard beats normal only 53% (target 70%).
- The live player side wins too often (14/20).
- Knights crossbow spam wins 50% against hard.
- Building models are placeholder boxes.
