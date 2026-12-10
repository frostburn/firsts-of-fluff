# Visual and audio review

Run these commands from the game repository. Chromium, Python Playwright, Pillow and FFmpeg are used for authoring evidence. The playable game has no dependency on these tools. Set `CHROMIUM` to an alternate Chromium executable when needed.

```sh
python3 qa/visual/capture.py --game . --out /tmp/scene-films
python3 qa/visual/record.py --game . --out /tmp/scene-films
python3 qa/visual/encounter_gallery.py --game . --out /tmp/scene-films/gallery
python3 qa/visual/handheld.py --game . --out /tmp/scene-films/handheld
python3 qa/visual/borrowed_fist.py --game . --out /tmp/scene-films/borrowed
python3 qa/visual/foley.py --game . --out /tmp/scene-films
```

For a paired film, run `capture.py` against the original and the release using separate output directories, then run:

```sh
python3 qa/visual/compare.py --before /tmp/baseline-films --after /tmp/scene-films --out /tmp/comparison
```

- **Deterministic films.** The harness supplies a repeatable random sequence and a manually advanced 60 Hz frame clock before loading the production HTML. It drives keyboard input, saves every other presented frame during six short actions, and logs read-only state alongside the images. A fixed camera crop retains each action in the same part of the frame. `--only walk punch kick evade throw tell` selects individual cases. Mobile screenshots include the actual HUD and touch controls.
- **Real-time film.** The browser records the actual arena canvas and its live Web Audio mix. The source frame rate is nominally 30 Hz; host performance can affect recording cadence. `arena-inputs.json` records what was pressed and when, with sample peak and RMS for the decoded mix. The original HTML includes the HUD outside this canvas capture.
- **Encounter gallery.** The official checkpoint save format selects a stage and wave. The reviewer approaches the first enemy wind-up, captures a full screen and sends a kick. All 15 slots produce distinct files. This is a visual sampling tool; `qa/campaign_review.py` owns full playthrough outcomes.
- **Handheld HUD.** At four portrait and landscape sizes, real two-contact touch events advance and kick at the first factory cage or at Mr. Cotton. The probe checks input release, movement, horizontal overflow, pause, controls, back, and resume.
- **Borrowed fist.** The second street encounter contains a bulldog and monkey. The script weakens the bulldog, retrieves the shed paw, backs away from the pack, turns, and lobs the converted attack. Each change of state produces a screenshot.
- **Foley reel.** Actual synthesis routines render at known time offsets into an offline Web Audio buffer. `foley-index.json` pairs names, times and signal levels with the uncompressed WAV. Use `--cues` to select the production event IDs being audited. The real-time film includes the score and overlapping effects.
- **Paired comparison.** `motion-comparison.mp4` aligns the two shots at the first key press. It plays each action at real speed and at quarter speed. Enemy AI, approach distance and responses can diverge after implementation changes. The film is silent; each real-time arena recording retains its mix.

For recorded evidence with the actual HUD and mix, pass `--full-screen` to `record.py` on both builds. `compare_live.py --before BASELINE/full-screen.mp4 --after RELEASE/full-screen.mp4 --out normal-speed-comparison.mp4` keeps native playback speed, uses the release recording for the soundtrack and labels each build. The independent release verdict and complete rubric are in the [archived presentation review](https://github.com/frostburn/firsts-of-fluff/blob/68736fe3a3f8a0f9c57be2d583e1d778d134733e/qa/visual/FINAL.md).
