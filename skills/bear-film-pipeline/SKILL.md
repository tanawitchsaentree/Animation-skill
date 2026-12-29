---
name: bear-film-pipeline
description: Pipeline for making the "survive a bear" 2.5D short films (this project). Use when asked to make/modify a bear-survival clip, re-time to a voice-over, or reframe to vertical 9:16.
---
# Order of work (the "7 prompts", fixed order)
1. Story + facts: `story_bear.md`. Only verified facts (Parks Canada "Safe travel in bear country" at parks.canada.ca/pn-np/mtn/ours-bears/securite-safety/ours-humains-bears-people; Wikipedia "Bear attack"; Bella Coola 20 Nov 2025 = date/place/11 injured/~20 people only). Never invent incident details; label re-enactment "ภาพจำลอง".
2. Voice first: user records own voice. Measure it into `audio/timing.json` (start/end per line, per key word). Everything below is timed to that, not the other way round.
3. Characters: `src/person.js` (PERSONS), `src/bearquad.js` (black/brown/polar), `src/prone.js` (play-dead puppet). Run `modelsheet.html` validator first.
4. World: `src/realscene.js` forest, `src/icescene.js` ice (polar bear must never be in the forest).
5. Shots/camera: `SHOTS` table in `src/main11.js`. One cut ~2-3 s, hold on the key word, move the camera only with a motivation, teaching shots (play dead) = one continuous move.
6. Acting/contact: head leads body, gait phase from distance travelled, hit-stop at contact, faces timed per beat (bear FACE map).
7. First 3 s: place + date + bear already visible; sub is the only text.
# Hard rules (learned the hard way)
- Teleport keys must sit EXACTLY on a time listed in `CUTS` (key at t and reset at t). A key at t+0.01 makes the actor sprint across the screen right after the cut ("bear runs backwards").
- Actor must face its direction of travel; `face` override only for standing/backing-up on purpose.
- Vertical 9:16: compose natively (three.js fov is vertical, so horizontal width shrinks ~3x vs 16:9). Re-plan every shot for 1080x1920: subjects centred, 2 subjects need distance or a cut, subs inside safe area (top 10%, bottom 22%, side 6%).
- Render: `node render.mjs --w W --h H --page index11.html --fps 60 --samples 1 --name X` (~6 min for 90 s). Check stills with `/tmp/grid.sh` (2x2) before a full render.
