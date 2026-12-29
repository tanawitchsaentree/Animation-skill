---
name: shot-spec-first
description: Before tuning any camera move, declare per shot what MUST be visible (actor, body parts, min/max size) and run the validator. Use for every 3D-cartoon short in this project; stops cut-off subjects, silly zooms and blocked lenses.
---
# Rule
1. Write `SPEC[i] = {note, must:[[actor,[points],minH,maxH]]}` for every shot BEFORE moving the camera. The subject of the shot is whatever the narration is about at that moment.
2. Run `node check_shots.mjs` (amazon/). It projects the points through the real camera at 4 times per shot and FAILS if a must-see point is outside the frame or the subject is too small/big. Fix the camera until it prints OK.
3. Every element that exists in the scene and matters to the story must be visible in at least one shot; hidden elements = bug.
4. Also check occlusion: `world.js` keeps trunks/leaves out of a corridor around every camera path (CLEAR). New camera => rebuild and look at a contact sheet.
5. Motion rules: never zoom/dolly toward something static for its own sake (reads as a joke); move sideways for parallax or follow something that moves. One purpose per move.
6. Look at the picture, not the numbers: final check is always a contact sheet (`remotion render --sequence --every-nth-frame=60`, then ffmpeg hstack).
