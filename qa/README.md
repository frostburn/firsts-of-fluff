# Keyboard campaign evaluation

From the repository root, run the following command in an environment with Python Playwright and Chromium.

```sh
python qa/campaign_review.py --root . --out /tmp/fluff-campaign --seeds 73 911 --capture
```

Set `CHROMIUM` to choose another Chromium executable. A local HTTP server on an ephemeral loopback port serves the selected checkout. Pass `--url` for an already running game or a packaged HTML build. The optional `--start 3.3 --end 3.3` arguments begin with the same localStorage checkpoint format used by Continue and stop when that wave clears. Full campaign runs always start a fresh profile on the title screen.

The browser receives Playwright keyboard events and clicks. Its animation clock runs at 60 Hz. A fixed seed controls Math.random. The agent observes the simulation every eight frames and only changes held keys when its intent changes. The observer wraps engine methods to record results. It does not grant health, place enemies, set positions, call the simulation step or advance campaign state. Audio synthesis runs with the browser output muted.

* **Jabber** closes, faces a target and holds punch.
* **Boxer** uses the same spacing and releases the punch button during recovery, pressing again in the buffer window to confirm the next blow.
* **Wrestler** closes to grab range, weakens heavy opponents, throws available targets and punches when a grab is unavailable.
* **Outfighter** works at kick range and evades an imminent, nearby windup when the recovery window permits.

All policies use the same emergency repair threshold, walk to objectives and advance story panels immediately. `report.json` contains per-encounter progress, incoming damage, action counts, sampled minimum health, grabs converted to throws, breaks and boss phases. `events.jsonl` is the event trace. `inputs.json` records the held keyboard state at each change with its frame number. Screenshots capture the first observed landed hit in each wave at 960 × 540 and the ending. Reported run times use the simulation clock and do not measure display latency or reading time. Health and enemy-state access make these deterministic comparisons unsuitable for certifying human difficulty or enjoyment.

The CLI exits unsuccessfully on a browser error, timeout, failed progression gate or excessive retries. Failed runs preserve the final observation and screenshot. `--styles` and `--max-ticks` limit experimental runs.

Use the optional diagnostic styles to investigate a specific choice. `stationary` holds J and never moves while an enemy is alive. `counter` watches windups, dashes through a late tell and punches the exposed seam. `frontliner` neglects enemies behind Bear when opponents remain ahead. `guardian` intercepts the nursery clown first. The last two policies isolate whether attention to Patch changes the outcome.

`python qa/compare_campaigns.py BEFORE AFTER` prints paired policy/seed outcomes. `python qa/pacing.py --root . --out /tmp/raf.json` measures wall-clock rAF cadence during a five-second fight with a 1280 × 720 headless Chromium viewport. The timing probe uses the browser's real clock. Its results describe this host and this short route; they cannot measure controller-to-display latency.

Two alternative boss patches in `qa/experiments` apply to baseline commit c5c2d8b. The escort patch applies to checkpoint af9838e. In a separate checkout at that revision, use `git apply PATH-TO-PATCH` and select that checkout with `--root`. The QA runner can live in another checkout.

Use `--require-best` with a fresh full campaign on the release candidate to check that the ending persisted its real final score. Locally served builds record a SHA-256 fingerprint of the ordered paths and contents of index.html, style.css, src and assets. For deliberate failures use the following command.

```sh
python qa/failure_review.py --root . --out /tmp/encounter-failures.json
```

The failure probe leaves Bear idle in the opening fight, then neglects Patch from the final nursery checkpoint. It reads the resulting loss messages, clicks Retry, checks the restored health and wave, reloads, and exercises Continue.
