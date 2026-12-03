# High Ground

A 3D commander strategy game that runs in the browser. You play a general: place your units, then direct them through attack and defense battles across four campaigns, 43 levels in all.

| Campaign | Front | Levels | Adds |
| --- | --- | --- | --- |
| First Command | Home Front | 13 | The base game, with four boss fights |
| Iron Tide | Western Front | 10 | Trenches, barbed wire, sappers, flamethrowers |
| White Wolf | Eastern Front | 10 | Escort squads, gun pits, snow and night battles |
| Jade Monsoon | Asian Front | 10 | Jungle, lagoon and typhoon maps |

Campaigns are listed in `CAMPAIGNS` in the simulation script. Progress is kept per campaign.

Access: First Command is free. Iron Tide is free and opens when First Command's last battle is won (`need`). White Wolf and Jade Monsoon are marked `paid` and stay locked. There is no payment provider yet, so the Unlock sheet's button reads "Coming soon". To test paid fronts, open the game with `?own=all` (or `?own=east`); `?own=` locks them again. The lock is client-side only and is not secure.

This is a prototype. The name is a placeholder.

## Play

Open `index.html` in a browser. Everything is in that one file. It loads three.js and two fonts from public CDNs, so it needs an internet connection.

## Deploy

There is no build step. Any static host works. On Vercel, import this repository and deploy with the default settings; `index.html` is served as the site root.

## Status

- Tested in desktop Chrome only. Touch controls, sound and phone performance are not yet verified.
- Progress is saved in the browser's local storage.
