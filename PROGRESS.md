# Development ledger

- Read the campaign brief and confirmed the selected repository contained only a license.
- Designed the title screen, five locations and epilogue in a practical-puppet noir style.
- Generated and prepared local artwork for locations, story panels, fighters, eight Bear poses, cast members, machinery and breakable props.
- Chose plain HTML, CSS and JavaScript for an offline build that opens directly from disk. Browser QA will exercise the release code.
- Implemented all 15 encounters, eight hero poses, enemy attack frames, grapples and throws, destructible scenery, weapon and repair pickups, witness escort, two phased bosses, rescue, uprising and ending.
- First automated Chromium playthrough completed every encounter, freed both prisoners, carried Bear’s brother and reached all Bunny and Cotton phases with no JavaScript or console errors.
- Visual playtest identified softness on the first pass of the stage backdrops. Replaced all five with dedicated high-resolution plates. Corrected stage floor perspective, added impact debris, readable boss windups, Cotton’s spreading shockwave, washer spin hazards and visible prisoner rescue staging.
- Fixed checkpoint restoration so only cages actually freed at the saved encounter remain open. The brother carry now starts at the in-world clothesline.
- Completed a second keyboard-input playthrough across all 15 encounters after tuning the boss attacks and scenery. Both prisoners, both boss transformations and the epilogue were verified.
- Compared desktop title, combat and dialogue captures with the concept. Inspected attack silhouettes and replaced fixed-cell crops with clean full-character cutouts. Phone review caught a camera offset at the left edge. Verified the correction in portrait and landscape.
- Verified health recovery, evasion, pause freeze, sound settings, loss, retry, saved continuation, and simultaneous touch movement and attacks. Added a 160 ms combat input buffer to preserve quick taps during recovery.
- Seven combat regressions cover throw collisions, improvised weapons, heavy grapples, cage checkpoints, the press shield, escort failure, repairs, and buffered input.
- Packaged the release as a single portable HTML document inside the browser ZIP, including all images, font, scripts, styles and synthesized audio. The managed browser blocks direct file URLs, so the extracted document was served on loopback with every additional resource request blocked. The portable playthrough reached the ending with no console errors.
