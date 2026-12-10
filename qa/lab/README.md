# Focused combat scenes

Serve a playable revision from a local HTTP server. Run the current laboratory against it with `python qa/lab/scenario.py SCENE TAG URL`. Python Playwright, Chromium and Pillow are required. The scenario names, starting positions and key sequences are in **scenes.json**. Set **CHROMIUM** to select a browser executable.

The runner starts the game normally, installs a seeded random stream and a controlled animation clock, then sets the listed encounter fixture once. All subsequent actions use browser keyboard events. Each sample records the game state, emitted events and the pixels actually painted to the arena. Full-page screenshots and normal-speed recordings are in the separate visual suite. The first footwork sheet includes the HUD; later sheets capture the arena canvas directly.

Compare **SCENE.json** and **SCENE.jpg** from the two tagged output directories in **qa/evidence/**. Timings count 60 Hz callbacks including hit-stop. These frame counts measure simulation alignment. Input polling, display latency and human reaction are outside their scope. The first pass-18 fixture was outside the first wave's movement bounds. Use **18-before-valid** for the paired vent comparison.
