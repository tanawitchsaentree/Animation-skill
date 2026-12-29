# PLAN: "แกล้งตาย" — 90 s short (1080x1920, 60 fps, narration + captions + SFX)

Status: plan only, nothing built yet. Story is fictional, built on the real Parks Canada style advice.

## Fact base (verify against parks.canada.ca before publishing)
- Brown/grizzly, defensive attack (surprised, protecting cubs/food): lie flat on the belly, hands clasped behind the neck, legs apart, keep the pack on. Stay still until the bear is gone.
- Black bear: do NOT play dead. Fight back, aim for the nose and face.
- Polar bear: never play dead. Predator, fight back.
- Never run. Bears sprint around 50 km/h.
- Gag rule: the camper does the right thing, but first he gets the wrong bear type in his panic.

## Story (logline)
A hiker learns "if a bear comes, play dead" and brags about it. The bear actually comes. He plays dead so well that the bear gets worried, pokes him, then tries to give CPR. The twist: the bear fakes dead back.

## Beat sheet, narration (Thai), shots (target times; final times come from the audio)
| # | Time | Narration line (TH) | Picture |
|---|---|---|---|
| 1 | 0-5 | "ถ้าเจอหมีในป่า ห้ามวิ่งเด็ดขาด" | Hook: hiker frozen, bear's shadow behind him, caption pops word by word |
| 2 | 5-14 | "ทริคคือ... แกล้งตาย" | Hiker lectures a squirrel with a stick as pointer, confident, rain falling |
| 3 | 14-24 | "แต่ต้องรู้ก่อนว่าเป็นหมีอะไร" | Quick insert cards: grizzly = lie down, black = fight, polar = run away jokes. Info card style, big text |
| 4 | 24-34 | "แล้ววันหนึ่งมันก็มาจริงๆ" | Lightning, bear roars (reuse roar shot), hiker double-take with "!" |
| 5 | 34-44 | "เขาทำตามตำรา... ล้มตัวนอนคว่ำ" | Dive, flat, hands behind neck, legs apart. Slow-mo, dust puff |
| 6 | 44-58 | "หมีเดินมา ดมแล้วดมอีก" | Camera low at ground level, bear sniffs, giant nose fills frame, held beat, silence |
| 7 | 58-68 | "ตายสนิทจนหมีเริ่มเป็นห่วง" | Bear pokes him, tries to roll him, panics, does chest pumps |
| 8 | 68-78 | "นี่แหละ ข้อสำคัญ ห้ามขยับ" | Hiker's eye opens a crack, then a fly lands on his nose, internal struggle |
| 9 | 78-86 | "หมีเลยนอนลงข้างๆ แล้วแกล้งตายตาม" | Wide: both flat side by side. Rain stops, sun breaks |
| 10 | 86-90 | "สุดท้าย ไม่มีใครกล้าลุกก่อน" | Caption outro, one-line tip, loop-friendly freeze |

## Workflow for voice and text (from the pasted guides)
1. **Script first** (table above), one narration line per shot. Shots are tied to speech, so the gag timing moves with the voice if lines change.
2. **Voice.** Options: macOS `say -v Kanya` (Thai, installed, robotic), or record your own voice, or a local TTS. Each line is generated as its own file, so durations are exact.
3. **Timing.** Measure each line with ffmpeg and write `timing.json` (start, end, per-word estimates split by character count). The guide uses Whisper to get word times; it is not installed here, and is not needed when lines are generated one by one. If you record one long take, I install Whisper for word-level times.
4. **Story clock.** `story.js` takes shot start/end from `timing.json`, so camera moves, expressions and the "!" bang land on the spoken words.
5. **Captions.** Drawn inside `renderFrame` on the output canvas, deterministic from `t`: big bold font, word-by-word pop with a small bounce, keyword in yellow, safe area above the Shorts UI (bottom 20 % clear). Info cards in beat 3 use the same layer.
6. **SFX and music.** Synthesised with ffmpeg/Node (rain, thunder, footsteps, sniff, boing, pop), cut to the exact frame of each event. A quiet music bed ducked under the voice.
7. **Mix and mux.** ffmpeg joins video + voice + SFX + music, loudness normalised to about -14 LUFS.
8. **QA.** Draft at 540x960, contact sheet every 0.5 s, check for clipping, camera out of frame, caption overlap with faces, then final 60 fps render.

## To build
Voice/timing script, caption layer, SFX generator, mix script, story re-timing from `timing.json`, new shots: ground-level sniff close-up, side-by-side finale, info cards. Reuse: camper, bear, forest, rain, DOF, motion blur.

## Decisions needed
1. Voice: Thai `say` (fast, robotic), your own recording, or another TTS you have?
2. Language of narration and captions: Thai only, or Thai + English subtitles?
3. Ending: bear fakes dead back (above), or other?
