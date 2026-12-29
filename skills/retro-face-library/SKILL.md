---
name: retro-face-library
description: 21 retro rubber-hose cartoon faces labelled by emotion (grin, angry, stunned, scared, smirk, sad, delight...). Use when a character needs an expression: pick the emotion by name from the narration beat instead of drawing a face.
---
# Use
- Code: `src/faces.js` -> `RETRO` (name -> {th label, use hint}), `drawRetro(ctx, name, cx, cy, {skin,k})`. `person.js` already paints every RETRO face into each person's head set, so `posePerson(R, {expr:'smirk'})` works.
- Preview sheet: `node render.mjs --w 1960 --h 1100 --page faces.html --frame 0 --samples 1`.
# Pick by feeling (English key = Thai label)
grin ยิ้มกว้าง | content สุขสงบ | laugh หัวเราะ | delight ดีใจสุดขีด | angry โกรธขบฟัน | shy เขินอาย | cheer ร่าเริง | coy อ้อนๆ | cheeky กวนๆ | lovely น่ารัก | smirk ยิ้มเยาะ | silly ทะเล้น | zany บ้าๆบอๆ | sad เศร้า | sweet อ่อนหวาน | stunned ตกตะลึง | wink ขยิบตา | nervous ประหม่า | cackle ขำก๊าก | gentleman สุภาพบุรุษ | scared กลัวลนลาน
# Rules
- Change face every ~0.5 s in close-ups (reference channel does); hold one face in wide shots.
- Bear situations: meeting bear = stunned -> scared -> nervous; standing firm = nervous; play dead = (face hidden); relief = laugh/sweet.
- Old faces (happy, look, shock, scream, relief) still exist. Add new faces in `faces.js` only, keep the same {eyes, mouth} spec.
