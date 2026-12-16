# High Ground

A 3D commander strategy game that runs in the browser. You play a general: place your units, then direct them through attack and defense battles across five campaigns, 53 levels in all.

| Campaign | Front | Levels | Adds |
| --- | --- | --- | --- |
| First Command | Home Front | 13 | The base game, with four boss fights |
| Iron Tide | Western Front | 10 | Trenches, barbed wire, sappers, flamethrowers |
| White Wolf | Eastern Front | 10 | Escort squads, gun pits, snow and night battles |
| Jade Monsoon | Asian Front | 10 | Jungle, lagoon and typhoon maps |
| Steel Seas | Naval Front | 10 | WW2 naval battles: destroyers, cruisers, battleships, carriers with commanded squadrons, submarines, torpedoes |

Campaigns are listed in `CAMPAIGNS` in the simulation script. Progress is kept per campaign. All five are open: `owns()` in the interface script is the single place to lock a campaign behind a purchase.

This is a prototype. The name is a placeholder.

## Play

Open `index.html` in a browser, keeping the `visuals/` folder beside it. It loads three.js and two fonts from public CDNs, so it needs an internet connection.

## Deploy

There is no build step. Any static host works. On Vercel, import this repository and deploy with the default settings; `index.html` is served as the site root.

## Status

- Tested in desktop Chrome only. Touch controls, sound and phone performance are not yet verified.
- Progress is saved in the browser's local storage.

## Visual engine
The look lives in `visuals/`, separate from the simulation in `index.html`, which it never touches.

| File | What it does |
|---|---|
| `hg-visuals.js` | Terrain, sky, light, fog, plants, props, materials, HDR and grading, automatic quality |
| `hg-units.js` | Skinned soldiers, riders and horses for all four campaigns: movement, blending, the fallen, flags |
| `hg-fx.js` | Smoke, fire, flashes, sparks and tracers in one batched draw |
| `art-*.js` | Packed CC0 art. `art-eras.js` (Roman, Knights, Napoleonic) loads in the background |

Add `?classic` to the address for the old look. Browsers without WebGL 2 get it automatically. Art sources and licences are in `ASSETS.md`. The scripts that built the art and the battle tests are in `tools/visuals/` (they expect the original working folders, so paths need changing to rerun them).
