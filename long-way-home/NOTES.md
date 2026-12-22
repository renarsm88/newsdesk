# The long way home

A first-person 3D story game Reni is making as a surprise for his girlfriend Katja. She plays Katja; Reni is with her in the story.
Playable page: the claude.ai artifact "The long way home" (slug a7e9916f-cb06-4f2c-a686-dd3437ee5854). It can be edited from inside the page too, so always read the live files and carry those edits over before publishing.

## What he asked for
- One continuous story, nothing to click through. Film scenes show both of them; everything she plays is in first person.
- Katja: from Serbia, 167 cm, brown eyes, long dark hair, white top, wide jeans, otter hat. Reni: from Latvia, 190 cm, brown swept hair, stubble, beige shirt. Stats fit where they come from.
- A big cruise ship full of people. Realistic bodies, lips in sync with real voices.
- No markers or directions and no glowing items: she has to search and find things herself.
- Nothing ready-made on the islands: she makes the axe, cuts trees, builds fires and the raft.
- Solid people and barrels. A bag (I), team stats 1 to 100 that grow slowly (T).
- Health returns 1 point a minute. A barrel costs 1.5, other dangers more. Rakija and red mushrooms make the screen sway.
- If Katja dies after landing she starts again from the shore. If Reni dies she goes on alone and it gets harder.
- The goal is 4 to 8 hours of play with more characters. Build and test new story with the free voices first, record with ElevenLabs once the script is settled (he plans the Starter plan, and Creator for the month of the big recording).
- Reni's voice may be cloned from his own recordings. Do not clone Katja's without her consent.
- More characters will come: he sends names and photos.

## Where it stands
Part 1, island survival, is built (`survival.js`): day and night, hunger, fishing, hunting, shelter, blizzard, cave, shipwreck, wolves, a bear, and four strangers (Nils and Amara are loyal, Viktor steals the food at night and can be forgiven later, Tess depends on whether Katja shares food). Anyone can die; `S.loot.crew` and `S.loot.dead` keep track, and the ending counts who made it home.
The new scenes use free voices until he has approved the words. Then run `voices_eleven.py` without `--free` (about 9,900 credits).

The passengers: twenty fully detailed people made from ten invented faces (`p0` to `p9` in tools/build_people.py). New characters: photos only of people who agreed; for anyone else, invent the face.
The ship: no checklist on screen. 5 to 9 calm minutes (talks in `STORY.cruise`, sunset, dance), then the captain's ice warning and a hidden 155 second limit to search. Only what she found goes along; every character carries one thing (`BROUGHT` in game.js) and shares it once they join her.
His answers for the plot arrive through the private form "Our story" (https://claude.ai/artifact/Hz99AhwXuTosBTJEnm54U9, document `answers/reni`). Private: use them for the story, never copy them into this public repository without asking.

## Next, in this order (one part at a time, he plays each before the next)
1. Bigger islands to visit (1.5 to 2.5 h): each survivor's island gets its own story, puzzles and dangers.
2. New characters (1 to 2 h): their own jobs, secrets and conversations, plus people he adds from photos.
Mouse: Esc frees it, clicking the picture locks it. He tried the idea of a separate toggle and does not want it for now.

## Files
- `story.js` names, looks, stats, bottle messages, background talk, endings. `game.js` chapters and rules. `engine.js` sky, sea, camera effects, sound, voices.
- `human.js` loads `people/*.json` and their textures and moves them. `people.js` older sculpted people, still used for the otter hat and helpers. `ship.js` cruise ship and crowd (`crowd.json`). `models.js` island, props, raft.
- `voices/*.mp3` (packs loaded when needed) and `voices.json`: every spoken line with its pack and mouth-shape timing.

- `motion.json` recorded walking and running (CMU data; keep the credit on the end screen). `music/*.mp3` one looping track per mood.

- `voice-cache/` holds the finished ElevenLabs recordings. Keep it: without it every line would be paid for again.

## Tools (Python, in `tools/`)
- `voices.py GAME_JS OUTDIR` records all lines found in game.js and story.js with Kokoro (needs kokoro-v1.0.onnx and voices-v1.0.bin beside it). Run it again after changing any line, or that line is silent.
- `voices_eleven.py GAME_JS OUTDIR` records with ElevenLabs (the cast and moods are at the top; `--dry` only counts characters). The key is saved in the "newsdesk" cloud environment for api.elevenlabs.io. Only new or changed lines cost credits. This is the main voice tool now; `voices.py` is for free test voices.
- `build_people.py OUTDIR [name]` makes the people; the PEOPLE table at the bottom holds height, face, hair and clothes. Needs MHDATA pointing at the `assets` folder of the `ara3d-data` npm package (CC0 MakeHuman data; only its data is read).
- `split_glb.py people` must run after build_people.py: it turns the .glb files into .json plus images. The page host does not give .glb files to visitors on a public link.
- `build_crowd.py crowd.json` makes the crowd bodies. `browser-test.js` is the Playwright helper; its paths need adjusting.

- `music.py OUTDIR` composes the soundtrack (needs fluidsynth and the FluidR3 soundfont from apt). `motion.py ARA3D_INDEX_JS motion.json` extracts the movement data from the `ara3d` npm package as text.

## Ideas not done yet
- Motion capture for swimming, chopping and gestures (walking and running are captured already). Mixamo FBX files from him would fit here.
- His own recorded voice, real memories in the bottles, more characters.
