# Combat review of the preserved campaign

The opening two rats give Bear a target and a breakable chair within arm's reach. That is a strong way to introduce a belt brawler. The first screen also shows the central readability problem. The chair, both rats and Bear's striking arm overlap. The camera gives the storefront considerably more space than the contact. Read the opening encounter screenshot alongside the action log.

| Baseline policy | Campaign time, seconds | Bear damage received | Repairs | Throws | Losses |
| --- | ---: | ---: | ---: | ---: | ---: |
| Jabber, seed 73 | 72.27 | 13 | 0 | 0 | 0 |
| Jabber, seed 911 | 72.67 | 13 | 0 | 0 | 0 |
| Wrestler, seed 73 | 73.33 | 0 | 0 | 33 | 0 |
| Wrestler, seed 911 | 73.33 | 0 | 0 | 33 | 0 |
| Outfighter, seed 73 | 86.40 | 210 | 4 | 0 | 0 |
| Outfighter, seed 911 | 88.00 | 237 | 4 | 0 | 0 |

All six runs reached the ending through keyboard and UI controls. Timings are frames of simulated play and immediate story advances divided by 60. They exclude human reading and decision time. Damage is cumulative and can exceed the health bar through repairs, pickups and stage transitions.

The jabber simply aligns, walks into reach and holds punch. It uses 125 punches in each complete run. The wrestler takes a meaningful spatial action when it throws an enemy through the next one, yet it wins every exchange without exposing Bear to a single hit. The long-reach fighter pays heavily for the kick's recovery and gets little from reading a tell early. These policies demonstrate input routes. They cannot establish that the routes demand interesting decisions from a person.

*Streets of Rage 4* gives a throw immediate value through where the crowd lands and where the player stands afterward. Here the throw can already hit another toy, furniture and the edge of the room. When the rat dies within a held jab string, a player has little reason to discover that arrangement. *Fight'N Rage* makes a defensive read pay out in the following punish. In this build, an enemy often dies before beginning a committed attack. Both bosses took zero health from the jabber in isolation. Their phase changes are mechanically real but scarcely affect that policy's decision.

## Two isolated boss experiments

Every cell below is cumulative health lost in one fresh checkpoint encounter at seed 73. All 18 trials use the same keyboard agents. The experiments were evaluated in separate copies of the baseline.

| Encounter and policy | Baseline | Do not reset boss cooldown on hit | Arm a counter on three rapid hits |
| --- | ---: | ---: | ---: |
| Bunny / jabber | 0 | 65 | 27 |
| Bunny / wrestler | 0 | 17 | 0 |
| Bunny / outfighter | 46 | 36 | 56 |
| Cotton / jabber | 0 | 100 | 164 |
| Cotton / wrestler | 0 | 38 | 58 |
| Cotton / outfighter | 173 | 151 | 142 |

Ordinary repeated hits postpone the next windup by resetting the enemy cooldown. The timer variant exposed the bosses' moves and let the wrestler keep an advantage on Bunny. The raw three-hit rule created especially punishing bursts from Cotton. Preserve a clear tell, room to respond and a punish window. Treat incoming damage as evidence that enemies got turns, never as a quality score by itself.

The browser agents read exact coordinates and enemy timers every eight frames, and use deterministic controls. They cannot judge whether a person can parse a pose, hear an attack in a busy mix or find the joke funny. Human players should test those claims with the HUD and control guide exactly as shipped.
