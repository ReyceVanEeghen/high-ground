# Tactics lane: retreat, formations, French against British

Branch `claude/nap-factions`. Everything here is measured with the simulation in `index.html`; nothing is a guess.

| Script | What it does |
|---|---|
| `test.cjs` | `node --test tools/tactics/test.cjs`: silent move orders, rout behaviour, drill, squares, cavalry targeting, faction names |
| `rout.cjs` | Rout and rally measurements, every level and battle plan. `HTML=other.html` measures another build |
| `forms.cjs` | How often each formation is used, and how many trample hits land |
| `look.cjs` | Stills from the real page |
| `film.cjs` | Films a battle in the real page by stepping its clock, with a caption counting squares, columns and broken units |

## Results, Dec 16 (main 3451cbc against this branch, one seed, 60 battles per era)

Broken units used to run straight for their flag, through whatever stood in the way, and rally wherever they happened to be, often with their backs to the enemy.

| Era | Seconds spent running at an enemy (main → branch) | Rallied with back to the enemy | Broke again within 8 s of rallying |
|---|---|---|---|
| WWII | 99 → 19 | 21 → 1 | 62 → 29 |
| Rome | 323 → 61 | 37 → 10 | 52 → 49 |
| Knights | 180 → 39 | 23 → 3 | 11 → 22 |
| Napoleonic | 147 → 25 | 34 → 4 | 21 → 5 |

Napoleonic drill (both armies; yours unless you fix a formation): trample hits fell from 743 to 108 in 60 battles, because a square cannot be ridden down.

Unit value (random equal-cost armies, regression of the result on money spent per type; 0 is fair, ± is one standard error):

| Napoleonic | Hussars | Line Infantry | Cannon |
|---|---|---|---|
| main | +0.24 ± 0.26 | −0.17 ± 0.24 | −0.43 ± 0.30 |
| branch | −0.12 ± 0.26 | +0.01 ± 0.24 | −0.09 ± 0.29 |

Knights trampling is not why knights are strong: their value is +0.31 with trampling switched off and +0.30 with it on (800 runs each).

Casual-player campaign win rate after rebasing on main 78f384e (`CASUAL=1 node tools/balance/camp.cjs 2`, 120 battles per era), main → branch: WWII 56 → 49%, Rome 68 → 56%, Knights 55 → 57%, Napoleonic 57 → 55%. Main aims for about half.

Every Napoleonic battlefield loads, deploys and fights in the real page with 0 page errors (`node tools/tactics/levels.cjs nap`).

## Base Battle running away (Dec 16, after the handoff)

Nerve lost to hits is now 0.8 of before in Base Battle only (`SHARED.calm`; the campaign is untouched). Mirror matches, both generals Hard, 24 an era:

| Era | Worst moment, share of an army running (1 → 0.8 → 0.65) | Breaks per match (1 → 0.8 → 0.65) |
|---|---|---|
| Napoleon | 38 → 32 → 24% | 66 → 36 → 18 |
| WWII | 51 → 46 → 39% | 101 → 84 → 62 |
| Rome | 54 → 50 → 41% | 84 → 72 → 62 |
| Knights | 49 → 40 → 36% | 73 → 59 → 50 |

0.8 is a modest step. 0.65 calms it more, but at 24 matches the side win rates swing too much (17 to 63%) to tell whether it is safe; it needs 60+ matches an era first.

## Playing the British in Base Battle

The setup sheet has a "You lead" choice in the Napoleonic era. Picking the British hands your army the red coats, the Union Jack and the British regiment names (Foot, Light Dragoons); the enemy becomes the French. Leaving Base Battle puts the campaign back to French in blue. Checked in the real page both ways: `NAT=br node tools/base/page.cjs <dir> nap`.

## Dec 16 afternoon: orders, standing fast, horses

- One tap on a battle you can fight opens it straight at deployment, with the orders, scout report and advice on screen until you start (`node tools/tactics/flow.cjs <dir> [era]`).
- Your troops never fall back without an order (campaign): a broken unit of yours stands, shaken, and the log says so. The enemy still breaks and runs.
- Your horses stand where a charge ends instead of riding back to where they started, and look for work within 24 of where they stand, not 34.
- Machine guns (×3.2), tanks (×2.6) and armoured cars (×2.2) shred horses, and a horse that rides into steel or a gun nest takes 30 to 45. Equal-money WWII duels: cavalry lose to riflemen, nests, tanks, armoured cars and half-tracks every time (`node tools/tactics/duel.cjs ww 240 cav`).
- Casual-player win rate after retuning, 240 battles an era: WWII 48%, Rome 49%, Knights 46%, Napoleonic 50%.
