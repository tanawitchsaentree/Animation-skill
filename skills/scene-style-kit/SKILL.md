---
name: scene-style-kit
description: Reusable scene looks, camera grammar and motion smoothing for the bear-chase 3D cartoon shorts. Use when building a new scene or shot, choosing a background style (realistic painted forest vs illustrated pink/blue), setting up cuts and camera moves, or when the camera or poses feel jerky.
---

# Scene style kit (bear-chase)

All scenes are painted canvas cards at real 3D depths plus a perspective floor, seen by a perspective camera. Characters come from the `ink-character-kit` skill.

## Looks
- **Realistic boreal forest** (`src/realscene.js`, `buildRealScene(scene)`): painted sky with sun glow, snow mountains, three tree layers (far/mid hazed, near bark trunks + ferns), aspen with golden leaves, forest-floor texture with path, fog cards, light shafts, dust motes. Returns `{update(t)}`. Current default for realism requests.
- **Illustrated pink/blue graphic-novel look** (`src/brush.js`, `src/illust.js`): limited palette (pink, peach, blue, navy, cream, yellow), tapered ink lines, hatching, stipple, paper grain, boil by swapping 3 texture variants at 8 fps. Used in `main7.js` (vertical 1080x1920 test).
- **Non-photoreal 3D shader** (`src/npr.js`): 3-tone bands + hatching on real 3D models. The user rejected this for characters; keep it only if asked.

## Camera and motion rules
- Perspective camera that cuts between 5-6 angles, with eased orbit/push/pan inside each shot (`story9.js` SHOTS table: az, el, dist, target height, fov). No shake except a short zoom punch on impact.
- Camera target follows actors through a critically damped spring table (precomputed, deterministic). Never average past positions.
- Pose parameters pass through critically damped followers (`smoothActor` in `story9.js`) so motion eases and follows through.
- Hit-stop plus slow motion at the punch (`realToStory`), white flash for 0.1 s.
- Floor must extend past the camera (z up to +27) or a background wedge shows.
- Cards need wide tiling (x +-6 tiles) so orbiting never shows an edge.

## Known weak spots (not fixed yet)
- Far conifer crowns look faceted and the needle strokes read as rain at distance.
- Ink characters have no scene lighting or cast shadow other than an oval blob.
- Voice, SFX and music are not wired into the 3D scene pipeline (see `audio/` and `plan_playdead.md`).
