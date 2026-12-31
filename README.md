# High Ground

A 3D commander strategy game that runs in the browser. You play a general: place your units, then direct them through attack and defense battles. You can also step in and lead a squad in person.

| Campaign | Name in the game | Battles |
| --- | --- | --- |
| Greek | `gk` | 15 |
| Roman | `rome` | 15 |
| Knights | `med` | 15 |
| Samurai | `jp` | 15 |
| Napoleonic | `nap` | 15 |
| Valdren (World War II) | `ww` | 15 |

**Beside the numbered road** some maps carry battles that never have to be won to go on (`SIDE` in `index.html`). Gold crossed swords are the Great Battles, three each on the Greek, Roman, Knights and Napoleonic maps. The two dark red moons on the Valdren map are the night trenches: The Drowned Line, where you take a trench, and Dead Man's Trench, where you hold one. Night, first person, concrete bunkers to fight through, gas, and gore for adults that the Blood switch in Settings turns off. Every land battle of the WWII campaign is fought over the same kind of ground (`visuals/hg-waste.js`): shell holes full of water, trunks for woods, shells of houses, wreckage, standing smoke and the dead. Looks only. Rules: `LEVELS.tr1` and `tr2` in `index.html`; look: `visuals/hg-horror.js`; sound: `front/hg-horror.js`. `front/hg-incoming.js` is the fire that comes at the man you lead, in every campaign.

Every battle is open from the start and nothing is for sale. Progress is kept per campaign. A naval campaign (`sea`) is still in the code but is not on the campaign bar. Outside the campaigns there are a daily battle, Base Battle and a service record.

## Play

Serve this folder with any static web server and open it, for example `python3 -m http.server` and then `http://localhost:8000`. Everything the game loads is in the repository, so it needs no other site.

Keyboard in the general's view: Space pauses, P plans, 1 to 9 pick a card, Tab selects all, Shift with 1 to 8 picks a wing, T draws a line, K flanks, G advances, H holds, L re-forms, B retreats, V changes the view, F follows a squad, C leads the selected squad, N leads as the general, Escape lets go of a selection or closes a dialog.

Leading a squad in person: W A S D and the mouse, Shift runs, C crouches, left button strikes or fires, right button guards or aims. T calls the three nearest squads to follow you and attack whoever you attack, while the rest of the army keeps its orders; T again sends them back. Hand to hand:

- **Strike.** Move the mouse left, right or down as you click to choose the cut, or up to thrust. Hold the button to draw a heavy blow, which breaks a guard.
- **Guard.** Hold the right button. Men with guns or bows guard when an enemy is close in front. A guard costs breath and breaks when there is none left.
- **Parry.** Raise the guard just as the ring turns gold. The man who swung is left open, and your next blow does far more. The ring starts red for a heavy blow.
- **Dodge.** X, or tap A, D or S twice. **F** shoves, or uses the bayonet and butt.

Leading the army as the general (N): you ride behind the line and the whole army answers to you.

- **1 to 6** are orders to everybody: follow, attack, advance, hold, re-form, fall back. The order starts with you and runs down the line, nearest squads first. On an advance the cavalry keeps pace with the foot.
- **B** is the war cry. It steadies your men within 58 m and shakes enemies within 34 m. It needs 11 seconds before the next one.
- Ride along the front at a canter and each squad cheers you as you pass, which lifts its nerve.
- **H** takes the helmet rim off the screen (Greek campaign only).

`front/hg-general.js` holds all of this, for every campaign.

### The Greek campaign in the code

It fights with the Roman rules (`ERAS.gk.as='rome'`), so `ERA` is `rome` and `CAMP` is `gk`. `visuals/hg-greek.js` dresses the Roman bodies as Greeks, Persians and rival Greeks. Levels with `civ:1` are Greek against Greek. A phalanx takes less from the front and more from behind (`phalanx()` in `index.html`). The daily battle still draws from the five older campaigns, so that past days do not change.

## Deploy

There is no build step. Vercel serves the folder as it is, and every push to `main` goes live. `vercel.json` holds the security headers and lists the branches that get no preview.

## Status

- Progress is saved in the browser's local storage.
- Settings > Support has no contact address yet.

## Visual engine
The look lives in `visuals/`, separate from the simulation in `index.html`, which it never touches.

| File | What it does |
|---|---|
| `hg-visuals.js` | Terrain, sky, light, fog, plants, props, materials, HDR and grading, automatic quality |
| `hg-units.js` | Skinned soldiers, riders and horses for every campaign: movement, blending, the fallen, flags |
| `hg-fx.js` | Smoke, fire, flashes, sparks and tracers in one batched draw |
| `art-*.js` | Packed CC0 art. `art-eras.js` (Roman, Knights, Napoleonic) loads in the background |

Add `?classic` to the address for the old look. Browsers without WebGL 2 get it automatically. Art sources and licences are in `ASSETS.md`. The scripts that built the art and the battle tests are in `tools/visuals/` (they expect the original working folders, so paths need changing to rerun them).
