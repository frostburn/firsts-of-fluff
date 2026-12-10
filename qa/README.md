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
