# Animation production

## Camera distance and review scope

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
