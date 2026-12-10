# Final independent combat review

**Candidate 551a0a6 cleared the mechanical gates in this Chromium suite.** Eleven fresh-profile campaigns reached the ending, for 165 wave clears. Every campaign exercised both rescue locks, carrying Bear's brother, the final press, all tested boss phases and personal-best persistence. There were 0 encounter retries and 0 browser errors across those completion runs.

## Paired scoresheet

Each pair lists seeds **73 / 911**. Seconds are simulated browser-frame time including immediate story advances. Bear damage is cumulative and includes health later recovered. The same policies, input handlers and 8-frame observation interval drove both builds.

| Keyboard policy | Baseline seconds | Release seconds | Baseline Bear damage | Release Bear damage | Release repairs | Release score |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| jabber | 72.3 / 72.7 | 117.5 / 117.3 | 13 / 13 | 466 / 476 | 7 / 7 | 19944 / 20064 |
| boxer | 72.3 / 72.7 | 88.4 / 87.5 | 13 / 13 | 156 / 154 | 2 / 2 | 23694 / 23594 |
| wrestler | 73.3 / 73.3 | 111.7 / 117.6 | 0 / 0 | 223 / 201 | 1 / 2 | 23694 / 23694 |
| outfighter | 86.4 / 88.0 | 109.2 / 107.1 | 210 / 237 | 217 / 226 | 4 / 3 | 22564 / 22664 |

The baseline boxer and held-punch agent were effectively interchangeable. On the release candidate the boxer converts the same lane alignment into a faster clear, fewer stitches and a higher score. The wrestler completed 48 throws on seed 73 and registered furniture, bowling, club and borrowed-fist techniques during real wave clears. The kick policy registered crowd collisions in 9 rooms. These are distinct ways to work a crowd with measurable consequences.

In a separate seed-73 route the counter-reader earned **31 slips and 29 seam counters**, took 126 cumulative Bear damage and finished in 172.4 simulated seconds. Waiting for tells buys safety at a cost in time. Without deliberate positioning and timing the jabber still completed the campaign at both seeds. The game rewards mastery while leaving the simple approach viable.

The frontliner lost 18 points of Patch health. The guardian lost 0. The full nursery now gives the player a reason to interrupt the rear collector. Two deliberate failure probes also exercised the opposite outcomes. An idle Bear fell in 22.2 seconds; holding J through the rear ambush lost Patch in 23.4 seconds. Both Retry and reload → Continue returned to the correct encounter in each case.

## What the evidence supports

The clearest improvements are the spatial decisions. A heavy can lose its own fist, a committed opponent can be caught at the seam, and one body can become the second impact of a kick. Against the commercial reference point of *Streets of Rage 4*, recurring approach formations and the small set of enemy attack poses still limit surprise across repeat runs. The nursery collector and factory locks change where Bear goes; several ordinary waves still reward the same advance into line.

At 1280 × 720, a separate real-clock six-second opening encounter sample gave median/p95 rAF intervals of 16.7/16.8 ms on baseline and 16.7/16.8 ms on release. The respective maxima were 150.0 and 33.3 ms. These are short measurements on a shared headless host. No physical input latency, display response or target-device performance has been measured.

The policy runs use exact world positions and timers. A separate screenshot-guided review at cycle 11 successfully read Cotton's ground line, slipped, grappled and threw him through a crate, with time stopped between decisions. The final room screenshots show the collector warning and the cutaway through a crowded factory lock. None of these methods establishes first-session comprehension, human comfort with the timing or whether the jokes survive repetition. Those are the remaining commercial playtest questions.

## Reproduction

The tagged production checkout is `plushmore-release-candidate` at `551a0a63e4bf126423ffda4e7515b5018ac5dd57`. The real game files hashed to `2c813c602254e80ff9671e2d04c66211f825814688a5613a0ba8db108659e87e`. Use the latest QA scripts with either checkout.

```sh
python qa/campaign_review.py --root /path/to/candidate --out /tmp/candidate --seeds 73 911 --capture --require-best
python qa/campaign_review.py --root /path/to/candidate --out /tmp/candidate --styles counter frontliner guardian --seeds 73 --capture --require-best
python qa/failure_review.py --root /path/to/candidate --out /tmp/failures.json
python qa/compare_campaigns.py qa/evidence/campaign-baseline /tmp/candidate
```

Per-wave reports, event traces, input transitions and JPEG captures accompany each final run in `qa/evidence/campaign-final`. Real-time pacing samples and deliberate-loss records are retained alongside them. The four standard policies were repeated over both seeds on the baseline and release.
