# Fists of Fluff

A five-stage, single-player belt-scrolling beat ’em up set in Plushmore, a city of discarded living toys. Play as Bear, a patched-up teddy in a trench coat, as a nightclub protection racket leads him to his missing brother and Cotton & Co.’s extraction floor.

## Play

Extract the browser ZIP, then open **index.html** in a modern browser. This single HTML file embeds the artwork, font, sound synthesis and game code. It can also be served from any static web server. A keyboard or a multitouch screen is supported. Landscape gives touch players a wider view of approaching enemies.

| Action | Keyboard |
| --- | --- |
| Move across the street or between lanes | WASD or arrow keys |
| Punch and chain a three-hit combination | J |
| Kick | K |
| Grab or pick up a broken chair leg | L |
| Throw a held enemy | J, K or L |
| Evade in the facing direction | Space |
| Spend a spool to repair up to 40 health | R |
| Pause | P or Esc |

Stay in the same lane as your target. Weaken heavy toys or catch them staggered to grapple. A thrown toy can break furniture, strike another fighter or hit a wall. Walk over loose filling to recover and break crates for repair thread. Rescue both prisoners by striking their cage locks.

The game saves at each encounter when the browser permits local storage. **Continue campaign** restores the encounter with full health and two spools. Leaving or losing a fight returns you to its beginning. Sound preferences persist on the same origin. On a shared computer, starting a new campaign replaces the previous checkpoint.

## Source and build

The source distribution includes the game, final art assets, automated tests, packaging script, design document and progress ledger. Edit the HTML, CSS and JavaScript directly. The runtime has no build-time dependencies.

- **src/campaign.js** contains enemies, stage layouts, inputs and dialogue.
- **src/engine.js** runs the 60 Hz simulation, movement, AI, combat and progression.
- **src/render.js** draws stage scenery, puppets, damage progression, particles and hazards.
- **src/audio.js** synthesizes the score and sound effects through Web Audio.
- **src/app.js** connects the simulation to the story, controls, checkpoint storage and menus.

Run `python3 scripts/package.py` from any directory to recreate the browser and source archives in **dist/**.

## Verification

Run the combat regressions with `node --test tests/combat.test.cjs`. For browser checks, serve the repository with `python3 -m http.server 3000`. Use Python Playwright and a Chromium installation, then run each command from the repository root.

```sh
python3 tests/campaign_test.py http://127.0.0.1:3000/
python3 tests/interface_test.py http://127.0.0.1:3000/
```

Set `CHROMIUM` to the browser executable if it differs from `/usr/bin/chromium`. An optional second argument selects the screenshot directory. The campaign test plays using keyboard and menu inputs. The interface test covers failure, checkpoint recovery, sound, repairs, evade and simultaneous touch input.

Artwork was generated and prepared for this game. Anton is bundled under the SIL Open Font License in **assets/FONT-LICENSE**.
