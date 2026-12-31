# High Ground: handoff for the next person (31 December 2026)

Plain scripts, three.js r128, no build step. `index.html` holds the rules (`const SIM`), `visuals/` what is drawn, `front/` first person. The modern war is `ERA 'mod'`, `HGV.sf === 1`, four maps: Birch Line, Dead Moon, White Field, Black Wood. Live: Vercel deploys `main`.

## What went live with this push
- Dead men: the falls that lay there twitching for 3 to 5 seconds are not used any more (`fallOf`, `hg-units.js`), nobody crawls on as wounded (`LINGER`, `YIELD` in `md-wounded.js`), falls that ended propped on knees are swapped for flat ones (`FLATF`, `H.flat`), bodies go after about 7 seconds.
- Gun post: moves only when he fires.
- Ladders: both hands on the poles (`ladderAct` in `hg-hands.js`, `onLadder` in `hg-front.js`).
- Enemy and own squads attack from shell hole to shell hole with covering fire, pick the thin place, defenders shift along the trench (`lnHoles`, `lnWay`, `lnSoft`, `lnDrive` in `index.html`). Nobody stands about in the open.
- Slide: C while sprinting.
- New bodies and cloth for the modern soldiers, hands closed on the real gun shape, earth filled in behind the trench wood, cooler light, camouflage nets, smoke without blocky edges.

## Known faults, worst first
1. **Slab on some soldiers.** Now and then a man 8 to 15 m away (seen on running riflemen and on mortar crews) has a flat board from chest to ground through him. Not found. The stored shapes are clean (checked every copy in `HGV.poolsX`, including `mid8`), so look at the drawing: skinning rows, instance data, or something else drawn at his place. It was not caused by the new bodies: it was there before that merge.
2. **Floating machine gun nest**, reported by the owner. Not reproduced or looked at yet. Start with `mdWork`/`lnNest` heights against `HGV.height` on all four maps.
3. **Dead bodies that look alive**, reported by the owner on the version before this one. The causes above are fixed; he has not confirmed it.
4. Trench wood: first version of the fill. Walk along every wall on all four maps (`tools/visuals/modern/gap.cjs`) and look for places where a man still gets behind the boards.
5. Reload: hands were checked against the gun shape, a full look at every frame of every reload is still open.
6. Slide and the new attack were run in the game loop without errors; how they look on screen was not checked.
7. Not measured: frames per second on the owner's Mac in the modern war.
8. Win rate of a simple simulated player after the AI change: 11 of 16 (goal about 75%). It was 12 to 14 of 14 before.
9. Small: backpack antennas too long, loose board on top of some packs, sandbags near the gun posts drawn too simply.

## Half-finished work, not in main
Branches in the working copy only, never pushed: uncommitted edits to `hg-hands.js`, `md-arms.js` (reload) and `hg-people.js`.

## Checks
- `node --test tools/tactics/test.cjs` (80 tests)
- `node tools/visuals/modern/open.cjs . 2`: how long squads stand in the open. `LV=0 HG=. node tools/visuals/modern/winrate.cjs 14 casual`: win rate.
- Browser pictures (need Playwright, see `tools/visuals/harness.cjs`): `node tools/visuals/modern/look.cjs <folder> <map 0-3> <prefix>`, `dead.cjs` films men as they fall, `pose2.cjs` shows how every fall ends.

## House rules from the owner
No flags, no real units. Free (CC0) or own art and sound only, nothing paid. No bell or clink sounds. Keep saves working and battles unlocked. Keep the Roman bolt thrower and catapult. Bodies and arrows go quickly. He judges single full-size pictures.
