# Shared miniature film workflow

For new episodes, include the relevant [wind, lighting and physics checks](../../docs/miniature/realism.md) in review.mustSee before blocking. Record what the still shows separately from what the motion proof demonstrates.


For **still review**, run only check and still. Set review.poseStills to additional timestamps in seconds for individually rendered PNGs. Use [the user's distance guide](../../docs/miniature/references/camera-distance.png). Set framing to `miniature-human` for each human. The environment camper is checked automatically. The engine projects standing height every frame, with 5.8–7% allowed to accommodate perspective along the approach. Inspect actual silhouettes, foot contact and occlusion too.

From the repo root run `./setup.sh film` with Node 20+ and npm. Use FFmpeg with
libx264 on PATH or set FILM_FFMPEG to its executable. Apple Silicon can use the
bundled optional binary. For an existing Chromium set FILM_CHROMIUM to its path
before setup. FILM_SINGLE_PROCESS=1 is a fallback for restricted local environments.

Start in `bear-chase`. Copy a scene JSON under a new name. Keep the source example.
Use walking-contact for technical blocking and salmon-rapids for environment work.
Set review.bindings to the planned actor and prop IDs mapped to exact library IDs.
Set review.mustSee to specific visible requirements, stillAt and proofAt in seconds.
Use type environment for exterior sets. Blocking tests establish timing only.
For a new biome build the terrain for that place. Keep the rapids reference as a
quality target. No salmon until its model arrives.

```sh
cd bear-chase
scene=film-engine/salmon-rapids.json
npm run film -- check "$scene"
npm run film -- still "$scene"
# Inspect still.png and complete look.json
npm run film -- proof "$scene"
# Inspect proof.mp4 and complete motion.json
npm run film -- render "$scene" out/shot.mp4
```

Evidence lives beside the scene under `out/<scene-name>/`. Running still or proof
resets that stage to pending. Keep the generated hashes intact. Record a distinct
observation for each item in observations and set decision to pass only after
inspection. On failure state the defect, fix the shot, and repeat. For example,
describe where cast shadows fall relative to the key light and where the far bank
loses contrast. Review the two-second proof at normal speed and step through
contacts. A shorter shot uses its full length. Camera checks project actor centers
during review samples. Inspect cropping, occlusion, timing and anatomy yourself.
The reports document reviewer judgment. Hashes detect stale evidence and do
not certify taste or authenticate the reviewer. Review files stay local.

Compare [framing](../../docs/miniature/references/frog-lake-v4.jpg) and
[natural detail](../../docs/miniature/references/rapids-look-target.jpg) at
delivery size using [the checklist](../../docs/system.md#natural-environment-look-review).
Use `npm run film -- preview "$scene" out/shot.html` for interactive diagnosis.
Run `npm run film:test` for gate regressions and both scene simulations.
CI checks the technical pipeline and emits a blocking still for review.

## Runtime

Walking-contact is a technical blocking scene. Replace its stage, actors, props, camera and cues for production. Stage boxes supply the solid geometry for both Rapier and Recast. Use matching collision proxies in the stage for obstacles represented by art assets. Each `move` requests a Detour path over the Recast mesh. A Rapier kinematic character controller moves the actor and reports contact with other actors. Cues with `onContact` run on the next simulation tick. `initial` and `clip` refer to AnimationMixer actions. The director simulates at 60 Hz and exports at 30 fps. The video command exports the picture track for the existing narration/editing workflow.

Resolve each actor and visible prop through `library.json`. A prop uses `{"id":"aircraft","asset":"registered-model-id","position":[x,y,z]}`. When a shot needs an existing helicopter, register its actual GLB before rendering. A missing asset ID stops the build. A scene may select a different registry with `library`, a path relative to the scene JSON. Registry file paths are relative to the registry. Record the source FBX and baked clip hashes when adding retargeted motion. The camper's default walk uses the supplied Walking.fbx. The bear and wildlife entries use their embedded GLB clips. Preserve asset credits on publication.

Every command runs preflight before creating a preview or video. Scene JSON must list the five stack systems, and the checker confirms scene references, stage/camera values, cue targets, actor/prop asset roles, registry SHA-256 pins, animation bindings, required cue execution, and optional expected-event times. An incorrect role, missing model/clip, changed pinned file, absent system, unreachable move or missed contact fails before rendering starts.

The preview is a self-contained local HTML file. It uses the same simulation frames, Three.js scene, embedded textures, soft shadows and AnimationMixer playback as the MP4 exporter. Inspect heading against the path, foot contact, prop identity, the actual frame of reaction, and shadow detail at the delivery size before the full render.

## Salmon rapids shot

Use `film-engine/salmon-rapids.json` for the river setup. The river runs toward positive Z. Salmon swimming upstream should move toward negative Z. The scene seed places the rocks, river gravel, and individual conifers. Needles are drawn onto branch cards and the trunks use bark textures from the CoopChampions asset library. The banks and rock materials layer soil, mineral, lichen, moss, and dampness. The fixed camera captures reflection and refraction views once. The water shader distorts these views with moving ripples, and separate layers carry white foam along the surface and throw droplets and mist up where the current breaks. The bear uses the library idle clip and a small downward head turn. The model is adapted from [Grizzly Bear by freddy1231](https://sketchfab.com/3d-models/grizzly-bear-95baabcbc8634f6dace4376767a6024e), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The rapids color pass uses the scene depth to separate the shaded foreground, the warm opening over the bear, and the wooded bend. Low mist is sampled along the camera rays so it follows the valley floor and catches light near the opening. The refraction pass measures the distance to the riverbed to tint deeper water and preserve the pebbles in shallower areas. The plunge pool accumulates a separate layer of churning foam.

## Seasonal forest stills

Set `forest.season` in lost.json to `spring`, `summer`, `autumn` or `winter`.
Summer retains the approved sun. To compare stills without changing the scene,
run from bear-chase:

```sh
npm run film -- still film-engine/lost.json --season=winter
```

The override saves the main still and the five-second comparison pose when
present under film-engine/out/lost-winter. It leaves the original review alone.
Keep season settings in the JSON for normal production. The same trail seed,
hiker and lens are used in each season. Spring and autumn add seasonal
understory, blossom or leaf litter. Winter uses a procedural snowpack, frosted
pine sprays, depth-tested drifting flakes and deformable snow under the hiker. Snowfall itself does not progressively deepen the pack.

### Snow interaction

For the camper trail, choose `"forest":{"seed":459,"season":"winter","snowDepth":0.19}`.
Depth is in metres (0 exclusive to 0.35 inclusive). The driver samples ankle and
toe transforms from the bound camper walk and uses the traveled distance to
select phase. Snow resistance shortens strides, reduces speed and raises the
swing leg. A stop cue can opt into `"waitForSnowArrival":true` to let the route
finish. Make sure later actions still fit after arrival.

Height changes are sparse 1.28 m tiles at 2 cm spacing. Sole pressure compacts
powder and pushes some to the rim. Toe sweeps and displaced volume drive scuffs
and a fixed pool of 192 grains. Previously compacted routes have less resistance.
The transient mesh is rebuilt from contact events on backward seeks. Memory
grows with the area traversed. This model is tuned to a level collision stage
and the camper's boots. It is a game approximation, not a granular solver.

Run `npm run film -- check film-engine/lost.json --season=winter` for a CPU
benchmark without rendering. Timings exclude GPU work, compositing and capture.
Run `node --test film-engine/snow.test.mjs film-engine/lost.test.mjs` to check
the field, contact replay, season settings and framing.

## Actor Studio

Run `npm run studio` from bear-chase. The self-contained HTML bundles the example
cast, attached props, environment, Recast, Rapier and Three.js, and only draws
stills on demand. Run `npm run studio:test` for simulation tests. With Playwright
Chromium available, `npm run studio:smoke` checks offline drawing, changing the set,
adding a clone, importing a GLB, saving and reopening JSON, and the winter set.

A source file uses cast, beats, marks and props. See ensemble.json. Use a unique
ID for each role, mark, item and beat. Clone an earlier cast member with a new ID
and position. Independent skeletons share the loaded mesh and texture resources.
The compact editor targets the camper rig. For new rigs register model and clip
hashes in library.json and a template in director.mjs. Map custom gestures to
the rig in performance.mjs. Supply calibrated foot samples for snow locomotion.
Add a set through the viewer, keeping choreography in the director.

A beat starts at a timestamp, after an earlier beat finishes, or when the named
actor first comes within range. Delay is relative to that trigger. Walk ends on
arrival, so a slower approach in snow automatically delays dependent actions.
Overlapping actions on the same actor, failed dependencies and incomplete beats
are errors. The proximity trigger measures distance without visibility checks.
To check an exported script, run `npm run film -- check /path/to/scene.json`.

### Directing the camper

Give a look, wave, nod or point an actor ID to track a moving partner at head
height. Use a mark [x, y, z] for a fixed point in metres. Its elevation matters.
Place a distant trail marker farther down the path for a level pointing gesture.
Allow time for a large turn. A walk facing away from its destination now includes
a preparatory turn. Prefer an arrival trigger over guessing a fixed start time.
The editor opens at the saved review.stillAt. Check the silhouette at delivery
scale and inspect separate stills during the weight transfer.

The shared viewer samples the bound walk and stand clips, plans support in world
space, and solves the legs before posing the upper body. Each clone gets its own
timing from offset. Snow gait owns the feet while wading. The dry-ground contact
test in acting.test.mjs measures horizontal ankle drift between consecutive locked
samples, excluding swing and release. This does not measure toe roll or certify
motion quality. The stand and walk calibration applies to the camper skeleton.
