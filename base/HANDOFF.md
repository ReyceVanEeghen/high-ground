# Base Battle handoff, 16 Dec 2026

For the modern-build lane, now the only High Ground lane. This lane is parked. Branch `claude/base-economy`, not on main.
It touches only `base/` and `tools/base/`. `index.html`, `visuals/`, `sound/` and `map/` are exactly main's.

## What's in it
- **One fight-back rule for both sides.** The campaign's reflex only helped the player; here both sides get the same one.
- **Combined arms** works for every kind of damage: three different troops within 18 deal 15% more and take 15% less. A gold badge shows it.
- **Formations in Napoleon** (March, Line, Square). The shared engine only allows them in WWII, so `BaseBattle.setForm` and `drill()` do it here.
  Squads choose for themselves; with troops selected, the orders bar offers the three. Press the same one again to hand the choice back.
- **French v British.** Same troops, prices and income. French: repeat training speeds up by 20% a time, to 60%. British: 15% to 30%, line fire +12%, 15% less nerve lost.
- **Panic.** A squad that breaks costs friends within 12 some nerve (7, half for mixed troops and squares). It can never break them by itself.
- **A fourth field, Twin Hills.**

## What the simulations say (both generals on Hard; 60 matches an era is about 13 points either way, 15 a map is only a hint)
| | Your side wins | Side ahead at 2:30 wins | Most of an army running at once |
| --- | --- | --- | --- |
| WWII | 42% | 64% | 50% |
| Rome | 48% | 80% | 55% |
| Napoleon | 50% | 76% | 42% |
| Knights | 53% | 75% | 46% |

- **Nations:** French won 44% of 80 (49% before panic was halved). Even within the error, perhaps slightly British.
- **Trample is not too strong here.** An army of almost only cavalry won 0 to 3% with trample on and 0% with it off, in every era. No price change needed. `SHARED.trample` scales it (1 = the campaign's rule, 0 = off).
- **Too much running away.** About half an army is running at the worst moment in every era. Turning panic off barely changes it (42 to 54%), so it comes from the shared morale numbers in `index.html` (`hurt`, and 11 nerve lost for each friend dying within 14). Changing those changes all 60 campaign battles.
- **One-troop armies lose nearly every time**, so mixed armies are worth training.
- **Held back: The Long Vale.** The player's side won 75 to 92% there in Napoleon. Cause not found; the ground itself is symmetrical.
  `vale: { name: 'The Long Vale', terrain: [{ t: 'hill', x: 0, z: 0, rx: 14, rz: 10, h: 3.2 }, { t: 'ridgeX', x: -48, w: 11, h: 5.5 }, { t: 'ridgeX', x: 48, w: 11, h: 5.5 }], woods: [{ x: -20, z: -8, r: 6 }, { x: 20, z: 8, r: 6 }] }`

## Next, in order
1. Look at WWII on Open Ground (your side won 20% of 15) and Rome on Twin Hills (27% of 15) with 100+ matches each before believing or fixing them.
2. Tame the running away. Try it in `BaseBattle.hurt` first, so the campaign stays as it is.
3. Let the player pick the British. `makeLevel(era, map, level, 'br')` already works, but your side would still wear blue under a French flag; that needs a swap in `visuals/`.
4. Rome: 80% of early leads hold. Comebacks need help there.

## Don't bring back
`claude/base-economy-parked` (`7178dac`) also has `base/hg-juice.js`: sounds, living maps and headquarters collapse. Main has its own better versions now.

## Checks
`node tools/base/test.cjs` (rules, and all 60 campaign battles unchanged) · `node tools/base/page.cjs <dir> [era]` (real page) · `node tools/base/league.cjs mirror 60 hard` · `node tools/base/league.cjs nations 80` · `ONLY=cav node tools/base/allspam.cjs 40` · `node tools/base/forms.cjs <dir>` (picture)
