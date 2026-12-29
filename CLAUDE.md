# claude-shorts-kit: 3D-cartoon shorts by code (Thai user, reply in Thai, user is blunt, judge by pictures)
Two engines, same character style (inked white-head cards in a 3D world):
- `bear-chase/` three.js + Playwright + ffmpeg. 90 s bear-survival film. `src/main11.js` (16:9) and `src/main12.js` (9:16). Render: `node render.mjs --w 1080 --h 1920 --page index12.html --fps 60 --samples 1 --name X` (~6 min).
- `amazon/` Remotion + @remotion/three, real lit 3D + shadows, 12 s Amazon jaguar scene. Render: `npx remotion render src/index.ts Amazon out/a.mp4`. Contact sheet: `npx remotion render ... --sequence --every-nth-frame=60 --image-format=jpeg`.
Faces: 21 emotion-labelled retro faces, see skills/retro-face-library.
Read in this order: `docs/system.md` (workflow) -> `skills/*/SKILL.md` (copy them into `.claude/skills/` of your working dir) -> `docs/ref_railroad_analysis.md` (what the reference channel does) -> `docs/HANDOFF.md` (status/open work).
Non-negotiables learned from the user: native 9:16 composition (never squeeze 16:9); camera moves every shot but never zooms at static things; declare must-see per shot and run `amazon/check_shots.mjs`; teleport keys exactly on cuts; characters face their travel direction; foot phase from distance; only subtitles as on-screen text (70% height); never invent facts (label re-enactments "ภาพจำลอง", cite source); voice recorded by user first, then lock timing to it.
Setup: `./setup.sh` then follow the commands above. Facts used so far: Parks Canada "Safe travel in bear country" page, Wikipedia "Bear attack"/"Jaguar".
