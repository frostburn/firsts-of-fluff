# Independent release review · Fists of Fluff

**Release 551a0a6, original c5c2d8b.** The opening street now pays off the fiction through the controls. I grabbed a racketeer, threw him through the chair and another toy, then picked up the chair leg. The hat turns upside down, the boots follow, and the landing folds his body before he stands. A player can see where the next opportunity came from. That sequence was the clearest improvement over the original.

The cast still looks like felt puppets moving across painted scenery. Bear's boots pass each other while his shoulders and coat remain comparatively still. Enemy pairs can hide a warning under one another's feet. Against *Streets of Rage 4*'s crowd readability and the reaction animation of *Shredder's Revenge*, those are the main areas where the game still shows its construction. The release is a substantial, playable improvement with a distinctive comic encounter. Its appeal to a paying audience remains untested.

| Dimension | Original → release, out of 5 | Evidence and judgment |
| --- | --- | --- |
| Combat feel | 2 → 3 | Jab, kick and throw now start with separate loads. In the seeded opener, jab damage first appeared on captured frame 4, kick on frame 6, and the kick's secondary collision on frame 24. Baseline jab and kick both damaged on the first sampled attack frame, frame 2. |
| Responsiveness | 3 → 4 | The sidestep takes a committed input direction; movement still starts promptly. Two simultaneous touch contacts worked in four layouts. These checks do not measure display or controller latency. |
| Animation | 2 → 3 | The passing boot, loaded shoulder, compressed receiver and tumbling throw distinguish several phases of movement. Static upper bodies and the short set of opponent drawings are still visible. |
| Visual coherence | 3 → 4 | All 32 reviewed character source cels match the baseline checksums. Fitted deformation and the bulldog's missing paw preserve individual identities. The same pose renders at correct proportions from portrait through 32:9. |
| Enemy behavior | 2 → 3 | The second racketeer takes a lower lane; the bulldog braces against repeated light attacks; Patch can be pinned during the escort. Overlap remains possible in a crowded attack. |
| Gameplay depth | 2 → 4 | Point-blank crowd control, delayed secondary impacts, timed counters and a retrievable paw have different consequences. In the final second street checkpoint, I took the bulldog's paw, opened a lane, and killed the 24 HP monkey with it. An agent that reversed direction whenever the nearest enemy changed was cornered and lost. |
| Level design | 3 → 3 | The chair now matters in the opening exchange. The cage and washer cutaways expose defenders; a visible vent marks the danger area. The campaign still returns to three waves per district. |
| Audio | 2 → 3 | Hit, hurt and grab now have different transients and pitch envelopes. Their original isolated renders shared a recipe. The normal-speed comparison preserves the release's score and effects. First-time recognition, device audibility and listening fatigue need human sessions. |
| Narrative | 4 → 4 | The chipped button, loose filling and brother's rescue give the crime investigation material stakes. The room-specific throw line lands after a physical event. The principal story is still carried by static panels. |
| Physical comedy | 2 → 3 | The flying racketeer and detachable paw reach 4 in their own exchanges. The ordinary jab and some enemy recoveries are less expressive through the full sample. |

Marks use the original rubric's anchors from opaque or broken (1), through engaging in isolated scenes (3), to exemplary under pressure (5). They are this reviewer's judgments of observed behavior. Agents know coordinates and can inspect recovery state. They cannot establish first-time comprehension, long-session enjoyment, comic timing for human players, or commercial demand.

## Evidence

- `normal-speed-comparison.mp4` pairs full-browser recordings of the opening street. Each build runs its normal clock and receives actual keyboard input from the same adaptive policy. Enemy responses change the two input histories. The right-hand release supplies the audio.
- `motion-comparison.mp4` aligns the input frame for six deterministic actions. Each plays at normal and quarter speed. `motion-index.jpg` gives a still index; per-action WebPs, six-frame sheets and JSON preserve the full measurements.
- The independent gallery covers the first wind-up in each of the 15 official save slots, with the normal HUD. The separate campaign reviews establish wave completion and replay outcomes.
- The four touch cases cover 320 × 568, 568 × 320, 390 × 844 and 844 × 390. Each includes simultaneous movement and kick, input release, pause, controls, back, and resume. In additional aspect checks, x and y scale agree within 0.0004 at 600 × 790, 780 × 1000, 960 × 540, 1280 × 720, 1920 × 600 and 2560 × 720. The earlier ultrawide transform stretched Bear by 1.55×.
- The browser loaded all six release sequence cases without reported console or runtime errors. Captured state agrees across two independent baseline tell runs. The reference renderer was Chromium in a cloud environment; frame capture cadence depends on that host.

The production HTML, CSS, JavaScript and all bundled assets used for this review were compared byte-for-byte with the frozen release.
