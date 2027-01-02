## เริ่ม session ใหม่หลัง Moose Fall

อ่าน [ข้อกำกับจากตอนล่าสุด](docs/miniature/realism.md) และตรวจตามลำดับ check → still → look → proof → motion → render ทุกครั้งที่ผลิตคลิป อ้างอิง [งานที่ส่งแล้ว](episodes/Moose-Fall/) สำหรับจังหวะตัดต่อและเครดิต ระบบ active ragdoll ยังเป็นงานพัฒนาต่อ

## Interpreting performance directions

Read [AI-DIRECTION.md](AI-DIRECTION.md) for forest direction. Interpret the user's natural language into a high-level brief and run it yourself when production is requested. An empty direction means a living idle. Walking continues through incidental events and edits unless the story motivates a stop. Preserve the active intent when the user adds a stimulus. Use the shared perception and motion systems. Keep frame timings and bone parameters out of the user contract. For free movement use a sustained goal (rest, travel, flee or hide). Add pursuers and disturbances to the world, let the actor sense them, then check decisions, support and the final pose. A specific destination or finishing gesture selects the authored beat scheduler. When asked for layered comparisons, hold the brief and seed fixed and change one input at a time. Examples of other worlds illustrate the method unless requested as content.

## New forest films

Before planning a new episode, apply the [Moose Fall feedback](docs/miniature/realism.md) to the set, motion proofs and cuts. Track wind, sunlight, physical contact and recovery in the shot review.

For new track or junction clips start with [Forest Studio](FOREST-STUDIO.md) and the project camera lock. Prefer goals and sense-driven reactions in the shared world. Keep existing episode cuts reproducible. Check the entire take for spinning, unreachable goals, sliding and long holds, including outside the proof window. Report any unviewed motion. Do not add a keyboard controller unless requested.

## Snow Wolves • revision handoff • 2026-12-31

For the Snow Wolves film, read [the current handoff](../02-Projects/Snow-Wolves/HANDOFF.md) first. The user rejected the first cut. Work from Film/src, preserve the first cut, and use the Film camera reference. Opening/ is historical. The bear river reference is Salmon-Rapids-Bear-v5.mp4. Other projects keep their own instructions.

# Animation production

## Continuity across cuts

When a character is already walking or running in the story, open the shot mid-stride and cut away while the character is still moving. Start the simulated approach before the edit in-point and place the destination beyond the out-point. Keep enough extra frames on both sides for acceleration and braking outside the cut. Carry screen direction, pace, supporting foot, posture, props and footstep audio through the edit. Let a visible story event motivate any stop. A new shot, narration cue or completed waypoint alone never calls for a pause.

Review the joined footage at normal speed with sound and then muted. Inspect both sides of each cut for frozen lead-ins, early braking, gait resets and duplicate footfalls. Correct timing in the take or edit, keeping the approved camera and a natural walking speed.

## Hook first for new stories

Start the first creative response with the proposed spoken hook in the user's
language and the opening image that makes it work, even with sound off.
Show the problem or consequence immediately. Keep the hook separate from
the full script when the user is still choosing an opening. If the user
already supplied a hook, preserve it and continue from the requested stage.

For survival scenarios, build from hook → plausible choice → visible consequence
→ turn → callback to the opening. Keep narration concise and clean. Let the
situation carry the joke. Do not mirror profanity from production feedback.
Keep advice accurate and distinguish hypothetical outcomes from reported events.
Stay at the requested writing stage. A concept or narration request alone does
not start storyboarding, scene construction, or rendering.

## Recurring miniature hiker

For new episodes continuing the hiker, start from bear-chase/film-engine/peej48/v4/A.json. Retain its camera, framing, red camper, grip and trail-pack unless the user requests a change. Keep each scene inside its project folder. For a new project continuing this character, carry over ../02-Projects/Snow-Wolves/.film-continuity.json before checking scenes. Keep the reference separate from the scene being tested. Run the shared film.mjs check and visually compare actual frames with V4. Custom renderers must check the same reference before launch. For Snow-Wolves use Film/src/shoot.mjs and the film-specific camera lock. Opening/ holds superseded tests. Keep alternate concepts out of final renders.

## Camera distance and review scope

Lock the miniature camera at a 45° downward pitch with an oblique view across the action. Compose each location with a visible foreground that frames the action, a sharp middle plane and soft distance. Use depth-aware tilt-shift focus, restrained highlight bloom, consistent directional light and contact shadows. Check that near foliage leaves hands, feet and props readable. When emotion cues are requested, use small symbol strokes beside the actor with eased motion, a single gentle overshoot and a fade. Avoid face emoji.

The user's [camera distance reference](docs/miniature/references/camera-distance.png) governs miniature human scale. Use the standing figures near the ramp as the guide. Target about 6–7% head to sole relative to image height, including vertical delivery. Keep the whole action in a clear middle band with soft near and distant scenery. Lock the lens and camera at one location. Check screen size, angle and visibility in actual stills. Camera altitude alone cannot establish distance. Frog Lake V4 remains the landscape and continuity reference. Adapt the setting to the brief.

For inspection requests deliver still images only. Stop after check and still. Never start playback, proof videos or full video export for a stills request. The motion review sequence below applies only when a video is requested.

## Start here for Codex and Claude Code

Reply in Thai. Follow the current user brief. Old handoffs and sample shots are context only.
For new miniature work, read [the engine runbook](bear-chase/film-engine/README.md),
the miniature section of docs/system.md and the skill below. On a fresh checkout run
`./setup.sh film`. Run `npm run film:test` in bear-chase after runtime changes.

1. Write the requested action, exclusions, exact casting, key frame and proof window in the scene review plan before blocking. If the user will supply an asset, leave it out until supplied. Report missing required inputs. Never silently substitute an asset, location or motion.
2. Use check → still → inspect look → proof → inspect motion → render. Open the actual reference and media. Record specific visible evidence for every check. If playback is unavailable inspect extracted frames and disclose the remaining timing check. Leave unverified items pending. Fix failed work at source and regenerate. Never prefill passes, loosen tests, change pins to hide mismatches or export through a legacy script to bypass review.
3. Report which artifacts you inspected and remaining differences. Only the user can designate a new benchmark. Salmon V5 is a working iteration. Use the supplied target for quality.

## Reusable studio

For a new story start with cast, beats and marks in bear-chase/film-engine/ensemble.json.
Reuse actors, captured clips, props, sets and seasonal presets across episodes.
Keep character IDs and episode timing out of shared renderer code. Prefer triggers
on arrival or proximity for interaction. Each clone gets its own pose and actions.
Read README.md, run the studio tests, and keep the offline starter small.

## New film runtime

Start new clips with the [shared film engine](bear-chase/film-engine/README.md) and its JSON scene. Use the same shot file for check, preview and render. Bind library models, the user-selected animation and every visible vehicle before rendering. Drive paths with Recast Navigation, contacts with Rapier, performances with Three.js AnimationMixer, and cues with the JSON director. Inspect the shot at delivery size. Keep legacy render scripts for reproducing their existing cuts.

## Miniature vertical films

For art direction use the user-approved Frog Lake V4 film and [still sheet](docs/miniature/references/frog-lake-v4.jpg) as the standard for future miniature films. Keep the high, oblique 9:16 miniature framing and fixed lens throughout, including seated scenes and prop interactions. Reserve close views for internal contact checks. Match the depth, lighting, prop detail and continuity at phone size. Adapt the scenery to the story.

For natural environments, use the [rapids reference selected by the user](docs/miniature/references/rapids-look-target.jpg) as the visual quality standard. Review a still from the actual shot renderer against it at delivery size before rendering motion. Check framing, light and color across depth, local vegetation and terrain, and surface detail. For water, also review a short motion proof for depth, flow, foam and spray. See the [natural environment checks](docs/system.md#natural-environment-look-review) for the details.

Start characters with a textured, production-ready rig. Use an existing animation library or recorded mocap for locomotion and full-body transitions where suitable. Reserve custom posing for scene-specific contacts and props. Check facial silhouette, planted feet, hand contacts and weight transfer in the shot camera before rendering the complete sequence.

For each miniature film, apply [the miniature production standard](docs/system.md#มาตรฐานงาน-miniature-survival-film) and the [Miniature Survival Film skill](skills/miniature-survival-film/SKILL.md). Plan with stills keyed to narration, confirm sharp look-development frames before setting depth of field, then review contact, head motion and vehicle heading in short proofs before rendering the full film.

During storyboard design, use GPT Image for stills keyed to the narration. Show both sides of motivated transitions, compare the miniature scale with Frog Lake V4 and check continuity. Save the chosen frames and prompts with the episode. Use GPT Image only as a storyboard reference. Keep all generated artwork out of the shot renderer. Build the environment procedurally or from scene assets, including the distant landscape, vegetation, lighting and sky. Never sample generated artwork for textures, placement, masks or color. Make an animatic only on request.

Use the shared engine registry for asset bindings. Legacy workflows apply only to their original cuts.
