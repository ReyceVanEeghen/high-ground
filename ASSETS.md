# Art sources and licences

The art and sounds below are CC0 (public domain dedication), except the recorded human movement noted under Carnegie Mellon; the fonts and three.js are under free licences that ask for their licence text to be kept with them. Nothing was bought; it is recorded here so it can be checked.

| Source | Licence | Where it is stated |
|---|---|---|
| Poly Haven | CC0 | https://polyhaven.com/license |
| Quaternius | CC0 1.0 | https://quaternius.com/packs/universalbasecharacters.html |
| Mesh2Motion | art, rigs and animation CC0 (its code is MIT) | https://github.com/Mesh2Motion/mesh2motion-app (README, LICENSE-CC0.MD) |
| Wyzowl SFX Kit (npm `@fastmotion/sfx` 0.7.0) | sounds CC0 1.0 | LICENSE-SOUNDS in the package |
| Kenney: Impact Sounds, RPG Audio (from npm `game-sound-effects` 0.2.6) | CC0 1.0 | https://kenney.nl/assets/impact-sounds, https://kenney.nl/assets/rpg-audio |
| Fonts: Inter, Saira Condensed (screens); Cinzel, Cormorant Garamond, Crimson Pro, IM Fell English, Shippori Mincho (names on the maps) | SIL Open Font License 1.1 | `lib/fonts-LICENSE.txt`; LICENSE in each fontsource package |

Files were fetched from GitHub copies, because the build machine cannot reach the art sites directly: `zhangjiashu210303/cc0-assets-cn` (Poly Haven), `Dallolz/moorfall-assets` (Quaternius, LICENSE.md CC0 1.0) and `Mesh2Motion/mesh2motion-app`.

## Poly Haven
- **Ground:** Rocky Terrain 02, Grass Ground, Brown Mud 03, Dry Mud Field 001, Forest Leaves 02, Forest Floor, Rock Face 03, Rock Face 04, Ganges River Pebbles, Farm Soil, Aerial Beach 01, Gravelly Sand, Red Laterite Soil Stones, Cliff Side, Mud Cracked Dry Riverbed 002, Burned Ground 01, Snow 02, Snow 03, Withered Grass
- **Surfaces:** Rustic Stone Wall, Worn Plaster Wall, Roof Tiles 14, Weathered Planks, Hessian 230, Green Metal Rust, Rust Coarse 01, Thatch Roof Angled, Brown Leather, Bark Brown 02, Denim Fabric 02, Metal Plate
- **Models:** Island Tree 01, Tree Small 02, Fir Sapling Medium, Rock Moss Set 01, Tree Stump 01, Dead Tree Trunk 02, Old Military Crate, Wooden Military Crate, Wooden Barrels 01, Metal Jerrycan Green, Ammo Box, Old Tyre, Bolt Action Rifle 7.62, Grass Medium 01 and 02, Dandelion 01, Weed Plant 02, Nettle Plant, Fern 02

## Quaternius
- Male Peasant (Modular Character Outfits) and Superhero Male (Universal Base Characters): the body, head, hands and clothing under every soldier's kit

## MakeHuman
- Ten heads and the skins (`visuals/art-people.js`, `tools/visuals/people`): shapes from the same CC0 base mesh and targets; all colour and relief of skin, hair, hands and nails is painted by our own scripts, no photographs
- Base body mesh, face and body targets, joints and weights (makehumancommunity/makehuman, assets released CC0 1.0, LICENSE.ASSETS.md): the faces, necks, hands and arms of every soldier (`visuals/art-man.js`), and the body on which our own uniforms were cut and hung (`visuals/art-coat.js`). Built by `tools/visuals/man/*.py`. None of its program code (AGPL) is used

## Mesh2Motion
- Human clips: rifle idle, walk, run, fire and reload; bow pull and release; shield idle; one-hand slash; spear thrust and throw; grenade throw; kneel; walk; jog; idle; mounted idle; fixing while kneeling; cheer; hit; four deaths
- Horse model with idle, walk, trot, run, rear and death

## Carnegie Mellon University motion capture database (not CC0; its own free terms)
- How the soldiers of the modern war walk, run, run bent double and move while aiming (`visuals/art-motion.js`): takes 35_01, 35_18, 136_13, and limp with a wounded leg: 139_22, reached through the BVH conversion by B. Hahne (github.com/una-dinosauria/cmu-mocap). Terms: free for all uses, may be included in products that are sold, the data itself may not be resold, even converted. Used with Reyce's yes of 29 December 2026.
- The same file, the same terms, for everything else he does (cut out by `tools/visuals/motion/seg.py`): 77_02, 82_08, 77_03 and 140_07 (standing about, aiming, on guard), 144_12, 144_17 and 144_07 (thrust, butt stroke, shove, parry), 140_09 and 77_16 (getting up), 77_09 (squatting under fire).
- "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."
- The falls and the blows that do not put a man down are ours: worked out by `tools/visuals/motion/sim.py` and `falls.py` with the MuJoCo physics engine (github.com/google-deepmind/mujoco, Apache 2.0), which is only a tool on our side; nothing of it is in the game. The grenade throw and the kick start from CC0 moves (Mesh2Motion).

## Made for this game
Helmets, armour, shields, bows, crossbows, muskets, swords, lances, uniforms and packs, horse trappers, flags, tents, houses, fences, sandbags, vehicles, guns, sky, water, smoke and fire.

## Code
three.js r128 (MIT), served from `lib/three.min.js` with its licence beside it. Nothing is loaded from another site.

## Made for this game (original, no outside source)
WWII vehicles, field gun, flak gun and the Mammoth (`tools/visuals/vehicles.py`), all flags, the Napoleonic battery, war elephant (`tools/visuals/elephant.py`), stone keep, command tents and pavilions, trenches, barbed wire, palisades, gabions, hedge bushes, title stills (rendered from the game itself).

Samurai soldiers, armour, helmets, banners, castle and buildings (`tools/visuals/samurai.py`), on the same Quaternius bodies and Mesh2Motion clips as the other armies. The six campaign maps (`tools/map/`), generated from our own code: no traced or borrowed map.

## Sound
Battle sounds are layered from the CC0 samples above and our own synthesis (`tools/sound/`). All music, horns and drums are our own synthesis. The Greek war cries, hymn and shield beats (`sound/gk_*.mp3`, `tools/sound/greek.py`) are our own synthesis layered with the CC0 shouts already in the bank. Greek and Persian helmets, shields, spears and armour (`visuals/hg-greek.js`) are drawn by our own code.

The modern war's reports, bursts, strikes, steps and drill are computed when they are needed (`sound/md-field.js`): our own synthesis, no recordings and no files. `tools/sound/front.cjs` plays them through the whole mix without a browser and measures them.

The inside of a tank (`tk_*`, `bed_tk*`, built by `tools/sound/tank.py`): steel plate, metal and pot hits and creaks by Kenney, latches, slides and thuds by Wyzowl. The ring of the spent case, the engine and the turret gear are our own synthesis; the case is worked out from the size of a real 75 mm one.
