# Forest Studio

## เปิดใช้งาน

เปิด Forest-Studio.html ใน Chrome หรือ Edge รุ่นที่รองรับ WebGL 2 และ DecompressionStream ไม่ต้องต่อเซิร์ฟเวอร์ เลือก **สร้างบท** แล้วดูภาพนิ่ง เลือก **ดูการเคลื่อนไหว 1×** เพื่อดูตามนาฬิกาจริง เครื่องช้าอาจข้ามเฟรม ตัวเลขหลังเล่นบอกจำนวนที่แสดง บันทึกบท JSON เพื่อเก็บงาน เครื่องมือหน้าเว็บส่งออกบทและ PNG การเรนเดอร์ MP4 ครบเฟรมใช้ CLI

### คำกำกับ

- เว้นว่างหรือพิมพ์ **พัก** แล้วกดสร้างบท ตัวละครจะยืนพักและหายใจเอง
- พิมพ์ **เดิน** หรือ **เดินตามทาง** การเดินจะเริ่มก่อนกล้องตัดเข้าและต่อเนื่องจนตัดออก ระบบคำนวณแนวทางจากพื้นจริง เลือกความยาวที่หน้าสตูดิโอได้ ค่าเริ่มต้น 8 วินาที ระยะที่ใช้ได้ขึ้นกับพื้นที่ในมุมกล้องและสิ่งกีดขวาง
- เพิ่ม **เสียงซ้าย** หรือ **เสียงขวา** แยกจากคำสั่งเดิน หรือเลือกเหตุการณ์ที่เวลาปัจจุบันในหน้า Studio ระบบจะคำนวณใหม่โดยรักษาเส้นทางและจังหวะก้าวเดิม ถ้าเป็นการเห็นตัวละครอื่นจะตรวจระยะ ทิศ และสิ่งบังก่อนหันสนใจ เหตุการณ์เสียงใช้ควบคุมท่าทาง การทำเสียงจริงอยู่ในขั้นตอนมิกซ์
- พิมพ์ **เดินขึ้นเนิน เหนื่อยหน่อย เช็ดหน้า** เพื่อให้กำกับการเช็ดหน้าตามระยะทางที่เดินได้จริง
- พิมพ์ **เดิน หมาป่าเข้าใกล้ โบกมือ ถอย** เพื่อให้มีการหยุดที่มีเหตุผลในเรื่อง

หน้า Studio รับคำสั้น ๆ และ JSON โดยตรง สำหรับคำพูดทั่วไป เปิด “ส่งต่อให้ AI ช่วยตีความคำกำกับ” หรืออ่าน [คำสั่งสำหรับ AI](AI-DIRECTION.md) โมเดลภาษาอยู่นอกหน้าเว็บ ข้อมูลจะอยู่ในเครื่องจนกว่าจะเลือกคัดลอกเอง

### การให้เป้าหมายกับตัวละคร

พิมพ์ **เดินไปเรื่อย** แล้วพิมพ์ **หมาป่าไล่** เพิ่มได้ หน้า Studio เก็บคนเดิม เส้นทางที่ตั้งใจเดิน และฤดูกาลเดิม จากนั้นคำนวณเทคใหม่ตั้งแต่ต้น หรือลองสั่ง **วิ่งหนี** กับ **หาที่หลบ** ในช่องเดียวกันทีละคำ การเดินกับการวิ่งเดี่ยวมีช่วงเร่งก่อนตัดเข้า ส่วนเหตุการณ์ที่เกิดระหว่างเทคจะเห็นการตอบสนองตามเวลา ตรวจผลที่ช่องเหตุการณ์และภาพนิ่ง ถ้าระบบรายงาน partial-cover หมายถึงมีบางส่วนโผล่พ้นที่กำบัง

ลองวาง JSON นี้ในช่องคำกำกับเพื่อทดสอบพื้นสั่นจากเบาไปแรง หน่วยความเร่งเป็นเมตรต่อวินาทีกำลังสองในแกน X กับ Z ความถี่เป็นเฮิรตซ์ เวลาขึ้นถึงแรงสูงสุดเป็นวินาที กล้องและฉากอ้างอิงพื้นเดียวกัน สังเกตท่าคนกับ recovery-step ในบันทึก

```json
{"action":"idle","duration":4,"ground":{"acceleration":[5.8,0],"frequency":1.45,"ramp":4}}
```

โหมดเป้าหมายอิสระใช้กับคนเดินป่าในฉากพื้นร่วม คำสั่งมีปลายทางแน่นอนหรือท่าปิดเป็นการกำกับแบบคิวเดิม ขนาดพื้นที่และกล้องคงที่ยังจำกัดระยะเทค ตรวจผลก่อนใช้งานจริง ตัวควบคุมทรงตัวมีขอบเขตกู้ตัว ถ้าเกินจะรายงานข้อผิดพลาด ยังไม่มีการจำลองล้มทั้งตัว

### คลังท่าวิ่งและโมเดล

เก็บ **Forest-Assets** ไว้ข้าง **Forest-Studio.html** แล้วเปิดไฟล์หลัก ระบบจะอ่านเฉพาะโมเดลเสริมที่บทเรียกใช้ ทดลองพิมพ์ **วิ่งมองหลัง**, **วิ่งถอยหลัง**, **วิ่งกลับตัว**, **เดินไปเรื่อย ทีเร็กซ์ไล่**, **เดิน มูสไล่** หรือ **เดิน PCX** แยกกัน หรือเปิดเมนู **ท่าวิ่งและคลังโมเดล** หากมีเทคอยู่แล้ว ให้เพิ่มผู้ไล่ด้วยการพิมพ์ชื่อพร้อมคำว่าไล่

บท JSON อ้างรุ่นโมเดลในคลังด้วยชื่อ จึงต้องใช้คลังเดียวกันเมื่อย้ายเครื่อง การนำเข้า GLB ส่วนตัวด้วยปุ่มเดิมแยกต่างหากจะฝังไฟล์ในบทเพื่อพกพา รถ PCX เป็นพร็อพจอด มีแนวชนรอบตัวรถ การเดินของสัตว์มาจากท่าที่ฝังมากับโมเดล ระยะก้าววัดจากการเคลื่อนที่ของปลายเท้า รูปร่างชนสัตว์ใช้แคปซูลร่วมกับระยะเอื้อมของหัว ไม่มีระบบชนรายข้อหรือการกัดจับ

The optional models are pinned GLBs in assets/field. The manifest records the original file hashes, clip equivalence, retained animation counts and output sizes. The three human motions contain retargeted bone tracks on the existing camper. The turn stores a non-cyclic root trajectory and the two loops keep only residual hip movement. To rebuild from the seven originals run node build-field.mjs DIRECTORY_OF_ORIGINALS in film-engine, then run npm run film:test and npm run studio:forest in bear-chase. The regular build uses the optimized files and does not need the original downloads. Run node field-smoke.mjs ../out/Forest-Studio.html STILLS_DIRECTORY in film-engine to test the local bundles in offline Chromium.

### Timing and verification

A walk with no endpoint uses a simulated approach and exit. The generated scene stores the whole take in duration and the requested on-screen frame count in edit.frames. For custom cuts duplicate the same take and use adjacent half-open edit ranges, for example {"in":30,"out":120} followed by {"in":120,"out":210}. Arrays movingIn and movingOut name actors that must be moving at those boundaries. Performance times are take-relative. Review frames, sound stimuli with at, visible events, footsteps and output frames are relative to the edit. Keep the same underlying take for cuts that share motion. Distinct environments require a continuity review.

The CLI and viewer evaluate the same final camper rig, including supports, elbow planes, wrist reach and carried props. A failed limit in motion-audit.mjs blocks export. The reported holds are for editorial review. For a single actor set FILM_MOTION_REPORT to a new JSON path with the check command for a per-frame trace. Check a delivery-size still and a motion proof before publishing. The old Reaction-proof.mp4 documents the earlier build.

## Build from source

Use Node 22 LTS with npm. From the repository root on macOS, Windows or Linux run these commands in order. A network connection is needed for the initial dependency download unless npm's cache is populated.

```sh
cd bear-chase
npm ci
npm ci --prefix film-engine
npm run doctor
npm run film:test
npm run forest:check
npm run studio:forest
```

Open out/Forest-Studio.html. If starting from the source-only kit use these commands or ./setup.sh forest from the repository root. No Amazon project is needed. For browser tests and video install Chromium with npx playwright install chromium and put FFmpeg on PATH or set FILM_CHROMIUM and FILM_FFMPEG to executable paths. Run npm run doctor -- --render. The default studio build does not require either tool.

```sh
npm run forest:smoke
npm run direct -- "เดิน หมาป่าเข้าใกล้ โบกมือ ถอย" out/take.json
npm run film -- check out/take.json
npm run film -- preview out/take.json out/take.html
npm run film -- still out/take.json
```

Inspect out/out/take/still.png and pose images. Record actual observations in look.json per film-engine/README.md. Then run npm run film -- proof out/take.json. Inspect the real-time proof and the entire preview, especially turns outside the proof, before completing motion.json. Render with npm run film -- render out/take.json out/take.mp4. A new shot or engine build invalidates existing reviews. The source export command from bear-chase is node film-engine/export-studio.mjs NEW_DIRECTORY. It refuses to overwrite a directory.

## How to extend it

A Thai command or a brief JSON file is compiled to editable scene JSON. The same director, Recast route planner, Rapier obstacles, Three.js animation clips, 60 Hz simulation and 30 fps playback are used for the offline studio and CLI. The brief uses metres with [x,z] positions. All angles stored in scene JSON are radians except the field of view in degrees.

```json
{"seed":459,"from":[0,2.6],"to":[0,-1.25],"pace":1.44,"gesture":"wave","animals":[{"start":[-2.24,-1.5],"mode":"approach","retreatOn":"wave","distance":2.35}]}
```

- brief.mjs compiles track or junction, optional creek, four seasons, camera and cast. Explicit positions are checked. Only automatic starts can move to clear space. Use the project camera lock when present.
- habitat.mjs owns terrain and static objects. Add optional objects with kind pine or rock, x, z, r, h in metres. Navigation cuts holes around the same solids. Grounding reads triangles directly. Rocks at most 12 cm tall, needles and fern leaves are decorative. Water and the bank buffer are excluded. There is no swimming or breakable ice.
- agency.mjs scores reachable routes using expected separation, obstruction across six sight lines, braking, grade and the cost of turning. If no threat is known, hide looks for a windbreak. locomotor.mjs calibrates the bound camper and integrates a reduced-order balance model. Both use the same precomputed take as the renderer.
- simulate(shot, soles, sampleWorld) accepts an optional synchronous provider evaluated at 60 Hz. It receives time in seconds and the current actor observations. It can return {entities:[{id,x,z,radius,height,velocity:[vx,vz]}],loads:{hiker:{force:[fx,fz],acceleration:[ax,az],friction:0.6}}}. Use SI units, stable unique IDs and measured velocity. Observations have no mesh or collider. Register an actual cast member for a visible pursuer. Forces are newtons. Support acceleration is in the ground frame. The optional hazard from 0 to 1 describes a known danger, noise sets audible range in metres. Neither is required to react to an approach.
- response.mjs handles sight, audible footsteps, signals, target memory, approach, watch, follow, escape and stopping. Inspect the event log for noticed, response, blocked and route. Deliberate unreachable marks fail validation. Scripted acts still define intent. The engine does not invent narrative beats.
- Each actor needs a registered model, measured motion and matching forward axis. The bundled reactive rig is the wolf. Other animal assets need their own gait and contact calibration. paws.mjs uses animated bone samples, short support intervals and bounded IK. The navigation lockedSlip value measures planned contact targets. The separate bodies report measures actual camper joints. Null means no measured support, not zero slip.
- The camera is fixed. Studio changes recalculate a take. It is not a controller-driven game or a general natural language interpreter. A technical pass cannot certify visual realism.
- Portable test order is npm run film:test, npm run forest:check, npm run studio:forest and npm run forest:smoke. Do not commit node_modules, generated previews, voice recordings or user paths. Asset terms are in [CREDITS](bear-chase/film-engine/responsive/CREDITS.md).
