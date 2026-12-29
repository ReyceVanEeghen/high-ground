# Combat audit: shooting, hits, kills, deaths

Dec 29. Read from the code at `70f03bf` (live that day, confirmed by five file fingerprints). Performance figures compare that build with the branch as pushed the same day.
Written for whoever builds the combat prompt. Every value below is the one in the code, not an estimate.

## 1. First person: what exists

### Weapons (`front/hg-front.js`, table `G`)
"Men" is damage counted in whole men. A man has 1.

| Weapon | Seconds between shots | Magazine | Reload s | Men a hit | Range m | Kick | Notes |
|---|---|---|---|---|---|---|---|
| Rifle | .95 | 8 | 2.2 | 1.05 | 62 | 1 | |
| Sniper | 1.7 | 5 | 2.8 | 1.5 | 95 | 1.7 | zoom 15 |
| Submachine gun | .115 auto | 32 | 2.4 | .18 | 34 | | spread .017 |
| Trench carbine | .112 auto | 32 | 2.1 | .62 | 58 | .62 | spread .009 |
| Machine gun | .085 auto | 120 | 4.2 | .15 | 60 | .3 | |
| Shotgun | .92 | 6 | 3.4 | 9 × .34 | 30 | 2.1 | spread .045 |
| Auto shotgun | .34 | 10 | 2.9 | 12 × .34 | | | |
| Musket / jaeger / matchlock | one shot | 1 | 3.3 / 3 / 3.4 | 1.25 / 1.5 / 1.45 | 42 / 70 / 46 | 1.7 | smoke, lock delay .12 s |
| Bow / crossbow / javelin | draw .8 / reload 2.5 / 1.5 | | | 1.1 / 1.4 / 1.6 | 75 / 62 / 26 | | |
| Blades and spears | .45 to 1.1 | | | 1.1 to 3 | 2.7 to 5.4 | | |

### Shot
- **Path:** an instant ray from the eye (`sight()`). No travel time, drop or drag for guns. Arrows, bolts and javelins take time to fly, but the hit is already decided when they leave.
- **Spread:** weapon spread (or .005) × .22 aimed × .7 crouched × (1 + 2.2 × speed), plus .011 for each unit of bloom (× .45 aimed), plus .009 unaimed. Bloom gains .22 × kick a shot and fades 1.9 a second.
- **What stops it:** ground, trench walls (`H.shotStop`), men. No penetration, no ricochet, no material other than ground and trench wall.
- **Recoil:** one impulse into the camera springs (`front/hg-body.js`, `shot(k)`), random roll, no pattern for each weapon.
- **Tracer:** a line .055 to .09 wide drawn at once, not the round itself.
- **Muzzle:** flash on 30% of automatic rounds, black powder is 11 puffs, 1 to 3 wisps from the barrel.
- **Sound** (`sound/hg-close.js`): crack, body, push in the chest, then four echoes at .048, .093, .151 and .232 s, and the bolt timed to the hand. All made as it is needed, no files.

### Hit
- **Where:** head ×3, limb ×.62, staggered man ×2. Head half-width .17, torso .31, legs .24; within .46 m of the line still counts.
- **Falloff:** from 60% of range down to .35; shotgun from 10 m down to .3.
- **The man:** pushed 1.3 m/s (2.2 by a blade), bends away from the shot for .75 s, and 1.15 s if a limb is struck (`visuals/hg-impact.js`, `H.smack`). A leg hit leaves him limping 2 to 3.6 s.
- **Blood:** up to 20 drops within 9 m, 9 within 20 m, 4 beyond; 260 at most; they land and stay 1.6 s. Cloth darkens by .30 a hit.
- **Voice:** a cry on 70% of blade hits. **Never on a gun hit.**

### Hit marker (`markHit`)
A white cross, .28 s, shrinking from 1.35 to 1. Red and thicker for a kill. Sound is the building sound sped up (`place`, .28 loud for a hit, .5 for a kill). There is no way to switch it off, and no head, limb or blocked variant. Headshots are counted (`F.heads`) and never shown.

### Death of others
- Fourteen or so falls chosen by direction and height of the hit, run or stand; five rag-doll falls for men thrown by blasts (`H.fell` in `visuals/hg-units.js`). Clips, not physics.
- Thrown from blasts at 2.2 plus up to 1.2 per metre inside; pieces only within 1.2 to 2.1 m.
- Bodies: 230 kept (60 on phones), 70 to 110 s each, still animated and still drawn as whole men.
- Trench battles only: men already dead, blood that pools and runs, rats, gas, flares (`visuals/hg-horror.js`).

### Being shot at, hurt and killed
- Rounds from real men crack past (`front/hg-incoming.js`): every .16 to .68 s in the World War, a sweep from machine guns, shells every 2.4 to 5.6 s, a barrage every 24 to 56 s.
- 4.5% of rounds aimed at him land, × cover (.06 low in a trench, .32 low, .55 crouched), for 6 to 13 of 100.
- Fear: sight narrows and blurs, hearing dulls, heart and breath. Regains 5 a second after 5 s.
- Down: .72 s fall, 2.3 s on the ground, then the next man of the squad after 4.2 s.

## 2. Command mode: what exists

- **Damage is a steady drain.** `fire()` takes `dps × dt` off the target's total. The shots on screen are drawn every .16 to 1.3 s for show and hit nobody in particular. Men fall when the total drops past the next man.
- Whole army scaled by `LETH = .38`. Cover: trench .4, dug in .55, wire .35, wood .75, flank ×1.4, crossfire ×1.25, height ±.05 a metre (.8 to 1.35).
- Volleys (bows, muskets) land when they arrive: .8 + .042 a metre.
- Blasts: 1.35 at the middle, .33 at the edge. Tank against tank: front ×.25 on the heavy hunter, rear ×1.35. **No plate thickness or angle anywhere.**
- Nerve: 0 to 100. Falls with losses (50 a full strength dug in, 105 in the open, ×1.7 flanked), 11 when a neighbouring squad dies. Below 60 they shoot ×.75; then shaken, broken, rallied. **Nobody surrenders.**
- Machine guns pin for 1.5 s: shooting ×.82 and slower. That is the whole of suppression. The man you lead has his own separate effect, so the two sides are not measured alike.
- Shown: words over the squad (FLANKED, CROSSFIRE, SHAKEN, BROKEN), a bar, coins, a log line. No casualty count, no suppression mark.

## 3. Against the prompt

| Prompt asks | Now | Gap |
|---|---|---|
| Rounds that fly, drop and slow | instant ray | **missing** |
| Crack first, report later by distance / 343 | both at once in first person; far squads delayed, but never more than .4 s | half |
| Impact by material, holes that stay | ground, trench wall, sparks on hard units | **mostly missing** |
| Penetration, ricochet | none | **missing** |
| Recoil pattern for each gun | one random kick | missing |
| No hit marker by default | always on | **easy, high value** |
| Wound by place, cries | bend and limp, silent when shot | cries are missing |
| Death by cause, light rag-doll, bodies frozen, 60 at most | clips, 230 live bodies | half; a speed gain too |
| Wounded who crawl, call, bandage | trench battles only, and few | mostly missing |
| Suppression the same for both sides | two separate systems | half |
| Armour by plate and angle | front and rear numbers | missing |
| Surrender | none | missing |
| Horror and brutality outside the trenches | mud and grime added on this branch | tone stops at the trench battles |

## 4. What it costs

MacBook Air, 1710 × 895 window at 2× pixels, first person in Valdren 13, 9 s a sample, battle clock running at full speed, page in focus.

Live and branch were run one after the other, so the machine was equally warm.

| Battle, first person | Quality step | Live | Branch, same sharpness | Branch as a player on Auto gets it | p95, live to Auto |
|---|---|---|---|---|---|
| Valdren 13 | 2, the one this Mac picks | 53.6 fps | 59.6 | **60.0** | 21.0 to 18.1 ms |
| | 1 | 40.7 | 44.1 | **58.5** | 29.0 to 19.6 |
| | 0, sharpest | 33.5 | 41.1 | not run | 32.8 to 26.7 (same sharpness) |
| Samurai 15, standing in his own army | 2 | 42.6 | not run | **49.6** | 25.4 to 22.5 |
| | 1 | 27.4 | not run | **38.7** | 40.5 to 28.0 |

An hour earlier, on a warmer machine, live gave 48.8 at step 2 in Valdren 13. Auto on the branch draws at most 1.5 pixels to a point (1.4 at step 2), so part of its gain is a slightly softer picture.

Faces a frame, the same moment in both builds: Valdren 13 3.36 to 1.46 million, Napoleonic 15 2.77 to 2.16, Samurai 15 3.36 to 2.34.

**Where a sharpest-quality frame goes (27.6 ms):** pixels are the limit. Half the pixels saves 9.5 ms, every man 4.4, all placed scenery 4.2, corner shade and soft distance 2.3, his own hands 1.2, shadows .3. The script takes 2 to 3 ms.

**Shooting without a pause** adds about 20 draw calls, 0.1 to 0.4 million faces (smoke), .2 MB sent to the card a frame, and no long frame above the ones already there. Drops and sparks are pooled. Tracers, flashes and smoke still make a new object each.

**Sound:** the battle starts about 100 voices a game second in Valdren before the player fires. Caps are 120 for his own weapon and 64 for the field. There is no shared cap and no limiter beyond one compressor.

**Room for more at quality 2:** in Valdren the frame waits for the screen, in Samurai 15 there is none. Count on 0 to 1 ms of card time a frame, and 10 ms of script. So richer effects should be script and sound first (flight, material, pattern, cries, wounded), and anything covering much of the screen (smoke, blood on the lens, haze) has to be paid for.

## 5. Against the budgets

| | Budget | Branch, Valdren 13 |
|---|---|---|
| p95 frame | 22 ms | 18.1 at step 2, 19.6 at step 1 (Samurai 15: 22.5 and 28.0) |
| Draw calls | 200 | 206 to 253 |
| Faces | .8 million | 1.2 to 1.5 million (Samurai 15: 2.8 to 3.4) |
| Pixels to a point | 1.5 | 1.5 at most on Auto |
| Load | 5 s | about a tenth faster than live in the workspace (Valdren 13: 10.8 s against 12.0); on the Mac live takes 8.2 s |

## 6. Not measured

- Card memory. The browser does not say.
- Sixty men and four tanks in a scripted fight, and a ten-minute soak.
- Heat: a fanless machine slows after some minutes, and no run was longer than a minute or two.
- How any of it sounds. That needs ears.

## 7. Bugs found on the way

- **Fixed on the branch, still in live:** a blow struck at a man who has just dropped out of the fight asked for a sound at no place. It threw, and every squad after him was not drawn that frame (`sound/hg-layers.js`).
- **Open, on live too:** in Rome 15 a squadmate's horse now and then comes within about a metre of the rider's eye (1 of 5 runs on live, 1 of 6 on the branch).
- **Open, on live too:** three flamethrower checks in `tools/front/melee.cjs` fail because the man is down before the parry is tried.
- **Seen, for the hands lane:** the player's own sleeve is a clean pale camouflage, while the squad beside him wears muddy plain green.
