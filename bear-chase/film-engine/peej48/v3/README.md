# หลงป่า • ฉบับริมแก่ง

จาก bear-chase/film-engine ใช้ node peej48/v3/make.mjs สร้าง B.json กับ C.json จากบทเดิม แล้วใช้ sh peej48/v3/run.sh check 'B C' และ sh peej48/v3/run.sh still 'B C' ตรวจภาพใน peej48/v3/out ก่อนบันทึกข้อสังเกตตาม README ของ film-engine แล้วค่อยใช้ proof และ render ตามลำดับ คำสั่ง still และ proof สร้างรายงานรอตรวจใหม่เสมอ

- ช็อต A และ D ใช้ไฟล์ที่เรนเดอร์แล้วใน peej48/film หากต้องสร้างใหม่ให้ใช้กระบวนการตรวจภาพและการเคลื่อนไหวของ peej48/film/run.sh เช่นกัน
- ช็อต B ใช้กระต่าย Take 001 ยาวประมาณ 42 ซม. เคลื่อนข้ามทางด้านหน้าคนตาม bounds ในบท
- ช็อต C ให้จุดบนหินอยู่ใต้สะโพกหลังถ่ายน้ำหนัก คุมระยะด้วย seat ของตัวละครและ forest.seat ของฉาก ทดสอบเท้าด้วย node --test peej48/v3/contacts.test.mjs
- โรบิน 3 ตัวใช้คลิป Bird|air_fly_A0 อิสระตามเส้นทาง flight แต่ละตัว ปีกกางประมาณ 23 ซม. ความยาววัดจากกรอบโมเดลในท่าบิน ดูค่าได้ด้วย node peej48/v3/measure.mjs
- กล้องทั้งสามสถานที่ห่างเป้าหมายแนวราบและแนวดิ่งอย่างละ 34 เมตร เลนส์แนวตั้ง 23 องศา
- รัน FILM_CHROMIUM ด้วยพาธเดียวกับ run.sh แล้วใช้ node peej48/v3/leaves.mjs เพื่อสร้างลมสามชุดใน out จากนั้น bash peej48/v3/assemble.sh, node peej48/v3/review.mjs และ bash peej48/v3/qc.sh
- เสียง Peej ต้นฉบับอยู่ใน Downloads จุดเปลี่ยนฉากอิงเฟรม 239, 557 และ 784 จากช่วงเว้นเสียงที่ใช้ในบอร์ด ยังไม่ได้ยืนยันข้อความต่อประโยค

## เครดิตโมเดลสัตว์

[Rabbit Rigged โดย FourthGreen](https://sketchfab.com/3d-models/rabbit-rigged-e7213589744d436b9d96e2dbb31198a5) และ [Eurasian Robin โดย Nestaeric](https://sketchfab.com/3d-models/eurasian-robin-free-download-1fe1c2ba2c854eaca7703cce3c296b57) ใช้ภายใต้ [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ปรับขนาด ความเร็ว และเส้นทางเคลื่อนไหว
