# Visual and page checks

They drive the real page in headless Chrome (`harness.cjs`), with the clock stepped by hand. Nothing here ships to players.

| Script | What it does |
|---|---|
| `smoke.cjs ww,rome,med,nap` | Deploys, starts and fights all 60 battles; reports page and shader errors |
| `walk.cjs <out> <era> <w> <h> [dpr]` | Every screen in turn (title, settings, help, map, orders, deployment, battle, plan, pause, result); reports buttons or text off the screen |
| `progs.cjs <era> <level> <steps>` | Lists every shader compiled after the loading screen. It must list none: each one is a freeze |
| `tri.cjs <era> <level>` | Triangles sent to the graphics card, by object |
| `play.cjs`, `ship.sh` | Same battle, same orders, same outcome as last time; then push |

Freezes: `visuals/hg-warm.js` keeps every compiled shader and compiles them all behind the loading screen. If a new effect uses a new kind of material, add one to `specimens()`.
