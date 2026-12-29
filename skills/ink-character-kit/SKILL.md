---
name: ink-character-kit
description: Build, check and reuse inked 2.5D cartoon characters (people and bears) for the three.js short-video pipeline in bear-chase. Use whenever a new character, costume, expression or pose is needed, or when limbs look detached, feet float, or a character must be reused across shots.
---

# Ink character kit (bear-chase)

Characters are painted canvas cards (head, torso, shoes) plus one-stroke tube limbs, placed in a 3D scene so the camera can orbit, pan and push in. Always build and check the character on the model sheet BEFORE using it in a shot.

## Files
- `src/person.js` : `PERSONS` presets (ben, ranger, gran), `buildPerson(opts)`, `posePerson(rig, state)`, `validatePerson(rig, poses)`.
- `src/bearquad.js` : QUADRUPED bear (use this one). `buildBearQuad('black'|'polar')`, `poseBearQuad(rig, state)`. Profile card body + tapered one-stroke legs, jaw opens on roar, rears up only when `rise` > 0.
- `src/bearcard.js` : old upright teddy-style bear. Do not use for animals that must look natural.
- `src/modelsheet.js` + `modelsheet.html` : renders every character (people and quadruped bears) x 8 poses and logs `ISSUES [...]`.
- `src/story9.js` : example of smoothing pose parameters (critically damped followers) and a cut-based perspective camera.
- `src/main9.js` : example scene (tiled illustrated forest layers, perspective floor, contact shadows).

## Workflow
1. Add or edit a preset in `PERSONS` (skin, hat 'beanie'|'flatcap'|'none', hair + hairStyle 'short'|'long', jacket [light,mid,dark], trim, pants, shoes, glasses, mustache, beard, scale).
2. Run `node render.mjs --w 1920 --h 1080 --page modelsheet.html --frame 0 --samples 1`, look at `out/still.jpg`, and read the `CONSOLE ISSUES [...]` line. It must be `[]`.
3. Only then put the character in a shot. Pose state keys: phase, amp, expr (happy|look|shock|scream|relief), tilt, lean, squash, hipsDrop, tuck, armsUp, throwArm, punch (-1 wind-up .. +1 jab). Bears also take rise, sit, spin, droop, armsOut, bounce and expr (grumpy|chase|roar|dazed|plead|sneak|happy).
4. Drive the state from a pure function of time, then pass it through the followers in `story9.js` so motion is smooth.

## Rules learned the hard way
- Limbs start at sockets measured from the painted torso (inside the body art) and are drawn behind the torso card, so arms never float. Do not place limb bases by hand; change the socket pixels in `SOCK` if the torso art changes.
- Feet are planted: after posing the legs, the hips are lowered so the lowest foot touches y = 0. Crouch uses knee bend (`hipsDrop`, `tuck`), not a hip offset.
- Cards face the camera (yaw = camera azimuth x 0.85). Flip a character with `scale.x = -1`.
- Limbs are one continuous smoothed tube. Never build them from jointed capsules or sprites; the seams show.
- Keep the validator green after every change to art or sockets. Add new checks to `validatePerson` when a new defect is found (hand through object, floating head, etc.).

- Animals must be anatomically right for their species (a bear walks on four legs). An upright bear was rejected by the user.
