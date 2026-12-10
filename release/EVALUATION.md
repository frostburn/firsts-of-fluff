# Fists of Fluff · release assessment

**The original game let Bear walk up to both bosses and hold punch. The polished campaign rewards three different answers to pressure.** Bear can tap through a combination, send an opponent through the furniture, or evade a committed swing and catch its exposed seam. The bulldog provides the most literal payoff. Split its seam, borrow its fist, and throw it at the next toy.

[Download the playable game](fists-of-fluff-browser.zip?raw=1) · [Editable source](fists-of-fluff-source.zip?raw=1) · [Watch the 14-second comparison with sound](normal-speed-comparison.mp4?raw=1)

## What changed in play

- A jab loads for three simulation frames. Kicks and finishers hold contact longer. A missed blow retracts, a struck toy folds around the impact, and a thrown body turns over its own shadow before landing. The walk uses the same Bear artwork, with the two feet moving on opposite phases of the stride.
- A jab catches the closest toy. A kick can send it into a second toy. Padded enemies brace against repeated jabs. A late evade creates a short opening to counter or grapple. Repairing takes two interruptible knots.
- Patch can be cornered. The local cage lock gates each rescue section, and the final press physically buckles onto its base. The club's four-note phrase returns during the walk home with Bear's brother. Clean encounters and distinct techniques contribute to a saved personal best.

## Results worth comparing

On the frozen build, **11 complete keyboard campaigns cleared all 15 encounters**, with zero retries and zero browser errors. All reached the ending, opened both locks, carried the brother, broke the press and saved the correct score. Two additional runs deliberately lost Bear or Patch and recovered the correct checkpoint through both Retry and Continue.

The following runs share seed 73. Times count simulated game frames with immediate story advances. Bear damage is cumulative across the campaign and includes health later recovered.

| Playing style | Time | Bear damage | Repairs | Distinguishing outcome |
| --- | ---: | ---: | ---: | --- |
| Hold punch and advance | 117.5 s | 466 | 7 | Finished with 19,944 points |
| Time successive punches | 88.4 s | 156 | 2 | Finished with 23,694 points |
| Grapple and throw | 111.7 s | 223 | 1 | 48 throws and 23,694 points |
| Kick and evade at range | 109.2 s | 217 | 4 | Body collisions in nine encounters |
| Read and counter | 172.4 s | 126 | 0 | 31 timed slips and 29 seam counters |

In the original, the first two policies each finished in 72.3 seconds, took 13 damage, and allowed neither boss to complete a swing. On release the same two policies diverged on both tested seeds. In the nursery, the player who ignored the rear collector cost Patch 18 health. The player who intercepted it kept Patch unharmed. [Full paired campaign results](../qa/reviews/combat-final.md)

## Critical verdict

The strongest sequence is a throw through a chair into a second racketeer, followed by picking up the broken chair leg. The setting, animation, sound and next decision all contribute to the joke. Independent review rated responsiveness and gameplay depth **4/5**, up from **3/5** and **2/5**. Animation and physical comedy rose from **2/5** to **3/5** across the campaign.

*Streets of Rage 4* sets a higher bar for reading an attack in a crowd, and *Shredder’s Revenge* for an expressive reaction that carries through recovery. Overlapping puppets can still obscure part of a windup, Bear's upper body has fewer poses than his legs, and the five districts share a three-wave structure. First-time comprehension, comic timing for human players, replay desire and willingness to pay remain open. The ten-dimension rubric records the independent judgments and their limits. [Presentation review](../qa/visual/FINAL.md)

## Verification and evidence

- The bundled single HTML completed the original full campaign regression with every secondary network request blocked. The cloud browser prohibits direct file URLs, so this check served the extracted HTML over loopback. A clean extraction of the source reproduced the browser ZIP byte for byte. [Portable campaign log](../qa/evidence/portable/campaign.log)
- Eleven simulation regressions passed. The browser suite exercised story, pause, controls, sound, failure, retry and saved progress. Four emulated handheld layouts passed simultaneous movement and kick, release, pause and resume. Aspect checks covered portrait through 32:9. The 32 reviewed character source cels match their baseline checksums.
- Two independent review streams used real keyboard or touch events, seeded browser clocks, normal-speed recordings with audio, screenshots and animation strips. The campaign policies can see world coordinates and cooldowns. Their results demonstrate repeatable behavior. The sample does not establish hardware latency, device audio quality or player enjoyment. [Visual evidence archive](visual-evidence.zip?raw=1)
- All 27 retained investigations have playable source revisions. The branch also contains rejected experiments, paired scene traces, raw campaign inputs and events, and the two independent review histories. [Checkpoint index](CHECKPOINTS.md) · [Development log](../qa/reviews/development.md) · [Original playable build](fists-of-fluff-baseline.zip?raw=1)
