---
name: miniature-survival-film
description: Plan, stage, render, and revise vertical miniature 3D survival-story films from documented events, with reusable assets and rigged animation. Use for story-to-shot planning, location redesign, reference-matched animation, shot previews, and cinematic continuity on these projects.
---

# Miniature survival film

For human framing use the [camera distance reference](../../docs/miniature/references/camera-distance.png) in preference to earlier references. Aim for 6–7% standing height on screen with a clear middle plane. Keep checks to still images unless video is requested.

Start new film scenes with the [shared runtime and JSON shot commands](../../bear-chase/film-engine/README.md). Match every requested library asset before exporting the shot.

- Establish the real place, season, dated events, and confirmed sequence. Mark scenic details and actor reactions as reenactment choices. Keep the first 10 seconds visually synchronized with the promise of the narration. Begin with the physical event or decision, and make the risk readable without sound.
- In Animation-skill, use Frog Lake V4 and its [approved framing reference](../../docs/miniature/references/frog-lake-v4.jpg) for every miniature project. Maintain high, wide, fixed-lens framing through dialogue, fire and prop beats. Use close-ups for internal inspection only.
- Plan each scene and time change with stills before blocking. Plan one event, one clear point of attention, a distinct location or changed state, exit and entry beats, and a motivated camera position. Time the stills to narration. Create an animatic only on request. Keep scene changes continuous. Use a continuous take or design a motivated transition such as a near-tree wipe, matched movement, or a visible passage of time. Play through both sides of each transition at speed before a full render.
- Stage the world before filling the shot. Choose water, terrain, vegetation, routes, and lighting from the location. A lake needs an open expanse and depth between banks. A trail follows terrain, compresses ground texture subtly, and should appear only where people plausibly walked.
- Reuse the project’s scene kit, textured meshes, rigs, retargeted actions and capture takes. Drive the character with animation clips. Add scene-specific head and eye targets, planted hands and feet, and prop or foliage contact. Define routes, timing, stride, foot plants and individual actions in structured scene data. Stagger reactions and track every actor and prop through transitions. Validate skinning and feet at the intended lens.
- Prove the set in sharp stills first. Establish distinct silhouettes, depth layers, light, materials, water and contact shadows at the Frog Lake V4 benchmark. Compare focus-off and focus-on renders at phone size. Use camera depth of field with a tilted focus plane or a depth-aware composite from the scene. Keep the story action and contact points readable through the soft foreground and background.
- Record the bow axis and pivot for moving boat meshes. Stage the boat state, trajectory, heading, reason for any rotation, and the wake together. Inspect the path and heading arrows from above and play the action in the delivery camera. Retarget gaze from the animation's fresh pose each frame. Limit head turn relative to the chest, blend with the shorter rotation, and use a torso turn or step to look behind. Inspect heads at normal speed and frame by frame.
- Check planted feet and any sound or ripples at the actual contact frame. Review the opening, disembarking or other close contact, and both ends of a time transition as moving proofs before rendering the sequence.
- Bind cue times to final narration when it is available. Use short proof renders for performance, geography and transition checks. Deliver a silent proof with provisional cue times when the preferred narration has yet to be recorded.
- In the Animation-skill project, locate `AGENTS.md`, `docs/system.md`, and the applicable `kit/<scene>/Story.md`. For a reusable package, asset trade-offs, and a scene handoff, read [Asset handoff](references/asset-handoff.md).
