# Independent presentation review

## Method and standard

*Streets of Rage 4* supplies the practical test for a crowded belt. Can I pick out the attacker's feet, guard, strike direction and recovery without reading a label? *Teenage Mutant Ninja Turtles: Shredder's Revenge* supplies the comedy test. Is there time to anticipate a gag, see exactly what hit what, and recognize the aftermath before the next gag lands? These are design references. No scores or measurements of those games were collected.

I used Chromium with fresh browser contexts, the normal Start and story buttons, and real keyboard events. The deterministic films repeat one opening approach with the same random sequence; each frame index counts 60 Hz callbacks. The original arena WebM uses the normal real-time animation loop, keyboard play and game audio. The cast sheet groups the actual game art. Desktop captures use 1280 × 720, portrait 390 × 844, and landscape 844 × 390. Browser plugin unavailable; Python Playwright matches the project's existing browser setup.

Each rubric mark is a critical judgment on this sample. **1** means broken or opaque, **2** functional with conspicuous friction, **3** clear and engaging in isolated scenes, **4** consistently expressive under pressure, **5** exemplary enough to study. These ordinal scores do not estimate customer enjoyment or imply commercial validation. Automated controls know world coordinates; they cannot validate learnability, reaction comfort, comic timing for a person, or whether someone wants another run.

## Original campaign · c5c2d8b

| Dimension | Mark / 5 | Observation |
| --- | ---: | --- |
| Combat feel | 2 | The first jab deals damage before a wind-up is visible. The opponent remains nearly upright while the fist holds its extension. Strong moves mostly move the target sideways. |
| Responsiveness | 3 | Movement starts promptly. A direction change can read as a flip between still images; the evade passes through a pair of rats and returns straight to guard among them. |
| Animation | 2 | One extended walk drawing travels along the floor for several frames, alternating with boxing guard. Punch and kick park at full extension. A thrown rat remains upright in flight. |
| Visual coherence | 3 | The tie, trench coat, ears, patched muzzle and palette make Bear recognizable across his printed poses. The rainy club and restrained title typography establish the setting. The two opening racketeers frequently collapse into one silhouette at the same depth. |
| Enemy behavior | 2 | In the opening approach both rats meet at the same y-coordinate. Their matching poses and approach obscure which one is threatening or stunned. |
| Gameplay depth | 2 | Jabs, kicks, grapples and equipment exist. The throw hits the bystander immediately in this setup and the three actors converge again. Spatial choice is difficult to read once the payoff has passed. |
| Level design | 3 | The opening bar and newspaper-like card direction have a memorable identity. The chair gives the opener a tangible prop. A significant part of the upper field is scenery; overlapping actors compete for a narrow belt. |
| Audio | 2 | The opening recording contains a score, hits and pickups. Punch, hurt and grab share the same impact frequencies and noise filter in the baseline synthesis. The field needs more distinct material and timing cues. Subjective listening on target devices remains open. |
| Narrative | 4 | The coat-check threat establishes extraction as a physical danger; the chipped button turns the investigation into a family story. The dry delivery leaves room for comedy. The first exchanges in the street have little situational payoff for the club setup. |
| Physical comedy | 2 | A stand-up rat hovers in a parabola and returns upright. The engine deducts 42 HP from the held rat and 28 from the bystander within the first two captured frames. The mechanics have already resolved the joke before its staging becomes legible. |

**Review verdict.** The cover makes a strong promise. In the first fight, my eyes could track Bear's hatless, tan head against the club. His feet told a less convincing story. A walk planted neither boot, a kick held a nearly identical pose for 22 frames, and a throw deposited two almost upright rats side by side. The art earns attention on arrival. The combat direction needs to earn it again with every contact and landing.

**First priorities.** Ground the gait. Give blows a short readable load, aligned contact, weight-specific recoil, and a recovery. Give the grapple a recognizable lift, turn and landing. Let the closest threatening opponent retain a separate footprint in a crowd. Preserve the existing chapter structure, nocturnal palette and Bear's model.

**Baseline capture index.** `walk`, `punch`, `kick`, `throw`, and `evade` each have an animated WebP and a labeled six-frame sheet. `observations.json` records state at the captured frames. `arena.webm` carries a real-time encounter with the game's original mix; it captures the arena canvas, while the HTML HUD is visible in `street.jpg`. `arena-inputs.json` records the inputs and audio measurements.

## First review · cycle 5, d7cd226

I replayed the same walk, jab, kick and evade against the two opening rats, then deliberately stood in their first telegraphed attack. On the every-other-frame film, the first lost target HP moves from captured frame 2 to frame 4 for jab and frame 6 for kick. The shoulder starts before contact; the rat compresses under the boot. The evade now lowers Bear's center of gravity. After 34 walking frames Bear traveled 140.2 units versus 142.8 in the baseline, so the visual change has little cost to distance covered.

Combat feel moves from **2 to 3** on this sample. Animation improves within **2**. The two main walk drawings remain apparent, and full-extension frames still depend heavily on the receiver selling contact. The two rats hide part of each other's arms. At the start of their attack the main tell is a pale floor oval which can also sit behind Bear's boots. My next review will look for a warning that stays readable in this exact overlap and for a thrown enemy that lands with a distinct change in pose. Other dimension marks remain provisional from the baseline.

## Second review · cycle 10, b4d693c

The same opening grapple now lifts and rotates the racketeer through a broad arc. Its shoes pass over its cap. Maximum displacement from the starting hold reaches 187.3 world units, versus 64.1 in the original sample. The landing compresses the body before it stands. The farther rat enters from a visibly lower lane, with roughly 28 units of vertical separation in the paired throw fixture. Physical comedy and enemy behavior move from **2 to 3** on this sample.

The throw still contacts the bystander within the first two captured frames in this naturally crowded opening. There is physical logic to this because the rats start close, but the chair and bystander damage compete for the same instant. This remains a staging weakness. Likewise, the new directional telegraph is easier to decode in open space. At close range the lead rat's warning can still run through Bear's feet and behind the second attacker. One timed action film is a more useful readability test here than a still showing the warning alone.

I also approached the first wind-up through the normal controls in all 15 baseline save slots. The 4.1 cage and 4.2 washer render over substantial parts of fighters during these attacks. See the baseline encounter gallery for the full HUD and each opening contact. These isolated scenes complement the independent full campaign runs; they establish visibility at an observed instant, not campaign difficulty.

## Third review · cycle 15, 13ef521

I repeated the grapple against the original pair. The first detectable bystander HP change now occurs on frame 6, compared with frame 2 at both earlier checkpoints. The inverted cap, visible ground shadow, and compressed landing divide the throw into readable beats. The two rats still look identical when they stand up. Their separate paths improve crowd legibility.

The all-encounter gallery shows the foreground cutaway working in the two factory contacts previously flagged: Bear and the workers are visible through the cage in 4.1, and the fighters read ahead of the washer in 4.2. The trade-off is that an occluding prop can all but disappear while a fighter overlaps it. This is most acceptable when combat is active and the interaction label returns as the sightline clears.

I also played the second street checkpoint to exercise the bulldog's detached fist. The bulldog reached 21 HP. Bear picked up the paw, retreated from the pack, turned and lobbed it at a 24 HP monkey. The projectile spanned eight simulation frames from input to confirmation. At point-blank range the same projectile can resolve before the first sampled frame. The available room changes the staging and usefulness of the move. This specific gag now works as a decision with an on-screen consequence. Physical comedy moves to **4** in this exchange, **3** across the sampled encounters.

Offline renditions of hit, hurt and grab now have distinct attacks and measured peaks of −15.15, −20.18 and −21.50 dBFS. The baseline produced the same waveform recipe and −13.39 dBFS peak for all three. Audio moves from **2 to 3** on cue differentiation. This was an instrumented check and a listening reel for a human reviewer. Device audibility and fatigue remain unmeasured.

**Priority before release.** Validate the final crowd, late-stage machinery and HUD together at portrait and landscape sizes. Keep an actual speed recording alongside the deterministic frame study: a slow-motion gag can sell a move that lasts too briefly to register in normal play.

## Open-street review · cycles 21–22

I used only the screenshots to decide a short keyboard sequence in the release-candidate opener. The first grab extended Bear's hands and missed. I closed the gap and pressed L again. The resulting instruction said to aim at a chair or toy. The throw sent one racketeer upside down through the furniture and the second rat, revealing the chair-leg prompt. I collected the leg and cleared the room with two strikes and full health. This is a more legible environmental story than the baseline's instantaneous pile-up. The combat information at the bottom of the screen briefly conflicted with the new advance objective after the room cleared; this was reported for follow-up.

In the cycle 22 gait, Bear's leading boot now passes the rear boot without his entire upper body switching into a boxing guard in mid-step. His coat and hands have much less independent motion than his legs. The walking film improved within an animation mark of **3**. On this Chromium host the 20 newly constructed gait poses each cost a median 3.1 ms, maximum 4.0 ms; 209 cached samples cost median 0.0 ms, maximum 0.1 ms for the pose lookup. These figures measure CPU time in the gait function, not end-to-end rendering or device performance.

The handheld audit drove simultaneous right and kick touch contacts against Mr. Cotton or the first factory cage at 390 × 844, 844 × 390, 320 × 568 and 568 × 320. Each moved 189.4 world units, released both contacts cleanly, and opened and closed the pause manual. No horizontal overflow occurred. The smallest action targets were 36 CSS pixels high. The portrait layout preserves the field between reserved control bands. In short landscape, the controls are close to the fighters' foreground feet. Real thumb occlusion and prolonged comfort remain open human tests.
